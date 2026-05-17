import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import * as bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { GoogleProfile } from './strategies/google.strategy';
import { JwtPayload } from './strategies/jwt.strategy';
import { AgeGroup } from '@prisma/client';

const SALT_ROUNDS = 12;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {}

  // ── Register ──────────────────────────────────────────────────────────────

  async register(dto: RegisterDto): Promise<{ message: string }> {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already registered');

    const passwordHash  = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const verifyToken   = uuid();
    const verifyTokenExp = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

    const user = await this.prisma.user.create({
      data: {
        email:         dto.email,
        passwordHash,
        firstName:     dto.firstName,
        lastName:      dto.lastName,
        ageGroup:      dto.ageGroup ?? AgeGroup.ADULT,
        verifyToken,
        verifyTokenExp,
        studentProfile: { create: {} },
        gamification:   { create: {} },
        subscription:   { create: {} },
      },
    });

    const appUrl = this.config.get<string>('appUrl');
    await this.mail.sendVerificationEmail(user.email, user.firstName, verifyToken, appUrl);

    this.logger.log(`User registered: ${user.email}`);
    return { message: 'Registration successful. Please check your email to verify your account.' };
  }

  // ── Verify email ──────────────────────────────────────────────────────────

  async verifyEmail(token: string): Promise<{ message: string }> {
    const user = await this.prisma.user.findFirst({
      where: { verifyToken: token },
    });

    if (!user) throw new BadRequestException('Invalid verification token');
    if (user.verifyTokenExp < new Date()) throw new BadRequestException('Verification token expired. Please register again.');

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified:    true,
        verifyToken:   null,
        verifyTokenExp: null,
      },
    });

    await this.mail.sendWelcomeEmail(user.email, user.firstName);
    return { message: 'Email verified successfully. You can now log in.' };
  }

  // ── Login ─────────────────────────────────────────────────────────────────

  async login(dto: LoginDto): Promise<TokenPair & { user: object }> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid email or password');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid email or password');

    if (!user.isActive) throw new UnauthorizedException('Account has been deactivated');
    if (!user.isVerified) throw new UnauthorizedException('Please verify your email before logging in');

    const tokens = await this.issueTokens(user.id, user.email, user.role);
    this.logger.log(`User logged in: ${user.email}`);

    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  // ── Google OAuth ──────────────────────────────────────────────────────────

  async googleLogin(profile: GoogleProfile): Promise<TokenPair & { user: object }> {
    let user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { googleId: profile.googleId },
          { email: profile.email },
        ],
      },
    });

    if (!user) {
      // Create new Google user
      user = await this.prisma.user.create({
        data: {
          email:      profile.email,
          firstName:  profile.firstName,
          lastName:   profile.lastName,
          avatarUrl:  profile.avatarUrl,
          googleId:   profile.googleId,
          provider:   'GOOGLE',
          isVerified: true, // Google already verified email
          ageGroup:   AgeGroup.ADULT,
          studentProfile: { create: {} },
          gamification:   { create: {} },
          subscription:   { create: {} },
        },
      });
      this.logger.log(`New Google user: ${user.email}`);
    } else if (!user.googleId) {
      // Link Google to existing local account
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: { googleId: profile.googleId, provider: 'GOOGLE', avatarUrl: profile.avatarUrl },
      });
    }

    const tokens = await this.issueTokens(user.id, user.email, user.role);
    return { ...tokens, user: this.sanitizeUser(user) };
  }

  // ── Refresh ───────────────────────────────────────────────────────────────

  async refresh(dto: RefreshTokenDto): Promise<TokenPair> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: dto.refreshToken },
      include: { user: true },
    });

    if (!stored || stored.expiresAt < new Date()) {
      if (stored) await this.prisma.refreshToken.delete({ where: { id: stored.id } });
      throw new UnauthorizedException('Refresh token invalid or expired. Please log in again.');
    }

    // Rotate: delete old, issue new pair
    await this.prisma.refreshToken.delete({ where: { id: stored.id } });
    return this.issueTokens(stored.user.id, stored.user.email, stored.user.role);
  }

  // ── Logout ────────────────────────────────────────────────────────────────

  async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      await this.prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
    } else {
      await this.prisma.refreshToken.deleteMany({ where: { userId } });
    }
  }

  // ── Forgot password ───────────────────────────────────────────────────────

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    // Always respond 200 to avoid email enumeration
    if (!user || !user.isActive) {
      return { message: 'If that email exists, a reset link has been sent.' };
    }

    const resetToken    = uuid();
    const resetTokenExp = new Date(Date.now() + 60 * 60 * 1000); // 1h

    await this.prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExp },
    });

    const frontendUrl = this.config.get<string>('frontendUrl');
    await this.mail.sendPasswordResetEmail(user.email, user.firstName, resetToken, frontendUrl);
    return { message: 'If that email exists, a reset link has been sent.' };
  }

  // ── Reset password ────────────────────────────────────────────────────────

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findFirst({ where: { resetToken: dto.token } });

    if (!user) throw new BadRequestException('Invalid reset token');
    if (user.resetTokenExp < new Date()) throw new BadRequestException('Reset token expired. Request a new one.');

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetToken: null, resetTokenExp: null },
    });

    // Revoke all sessions
    await this.prisma.refreshToken.deleteMany({ where: { userId: user.id } });
    return { message: 'Password reset successfully. Please log in.' };
  }

  // ── Change password ───────────────────────────────────────────────────────

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.passwordHash) throw new BadRequestException('No password set (Google account)');

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) throw new BadRequestException('Current password is incorrect');

    const passwordHash = await bcrypt.hash(dto.newPassword, SALT_ROUNDS);
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    await this.prisma.refreshToken.deleteMany({ where: { userId } });

    return { message: 'Password changed successfully. Please log in again.' };
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private async issueTokens(userId: string, email: string, role: string): Promise<TokenPair> {
    const payload: JwtPayload = { sub: userId, email, role };

    const accessToken = this.jwt.sign(payload, {
      secret:    this.config.get<string>('jwt.secret'),
      expiresIn: this.config.get<string>('jwt.expiresIn'),
    });

    const rawRefresh = uuid();
    const days = parseInt(this.config.get<string>('jwt.refreshExpiresIn', '30d'), 10) || 30;
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: { token: rawRefresh, userId, expiresAt },
    });

    return { accessToken, refreshToken: rawRefresh };
  }

  private sanitizeUser(user: any): object {
    const { passwordHash, verifyToken, verifyTokenExp, resetToken, resetTokenExp, ...safe } = user;
    return safe;
  }
}

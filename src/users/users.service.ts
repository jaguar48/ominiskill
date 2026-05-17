import { Injectable, NotFoundException } from '@nestjs/common';
import { BaseService } from '../common/abstract/base.service';
import { UsersRepository } from './users.repository';
import { PrismaService } from '../prisma/prisma.service';
import { User } from '@prisma/client';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService extends BaseService<User, UsersRepository> {
  constructor(
    private readonly usersRepo: UsersRepository,
    private readonly prisma: PrismaService,
  ) {
    super(usersRepo);
  }

  async getMyProfile(userId: string) {
    const user = await this.usersRepo.findWithFullProfile(userId);
    if (!user) throw new NotFoundException('User not found');
    return this.stripSensitive(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: {
        id: true, email: true, firstName: true, lastName: true,
        avatarUrl: true, role: true, ageGroup: true, timezone: true, updatedAt: true,
      },
    });
    return user;
  }

  async deactivate(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { isActive: false },
    });
    // Revoke all sessions
    await this.prisma.refreshToken.deleteMany({ where: { userId } });
  }

  // Admin
  async listAll(page: number, pageSize: number, search?: string) {
    return this.usersRepo.findAllPaginated(page, pageSize, search);
  }

  async getUserById(id: string) {
    const user = await this.usersRepo.findWithFullProfile(id);
    if (!user) throw new NotFoundException('User not found');
    return this.stripSensitive(user);
  }

  async toggleActive(id: string): Promise<{ isActive: boolean }> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    const updated = await this.prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      select: { isActive: true },
    });
    return updated;
  }

  private stripSensitive(user: any) {
    const { passwordHash, verifyToken, verifyTokenExp, resetToken, resetTokenExp, ...safe } = user;
    return safe;
  }
}

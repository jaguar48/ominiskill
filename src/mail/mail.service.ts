import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface MailOptions {
  to: string;
  subject: string;
  html: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host:   this.config.get<string>('mail.host'),
      port:   this.config.get<number>('mail.port'),
      secure: this.config.get<boolean>('mail.secure'),
      auth: {
        user: this.config.get<string>('mail.user'),
        pass: this.config.get<string>('mail.pass'),
      },
    });
  }

  async send(options: MailOptions): Promise<void> {
    const from = `"${this.config.get('mail.fromName')}" <${this.config.get('mail.fromEmail')}>`;
    try {
      await this.transporter.sendMail({ from, ...options });
      this.logger.log(`Email sent to ${options.to} — ${options.subject}`);
    } catch (err) {
      this.logger.error(`Failed to send email to ${options.to}`, err);
      throw err;
    }
  }

  async sendVerificationEmail(to: string, name: string, token: string, appUrl: string): Promise<void> {
    const url = `${appUrl}/api/v1/auth/verify-email?token=${token}`;
    await this.send({
      to,
      subject: 'Verify your OmniSkill Center account',
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:32px">
          <h2 style="color:#0f1f4a">Welcome to OmniSkill Center, ${name}! 🎓</h2>
          <p style="color:#374151">Please verify your email address to activate your account.</p>
          <a href="${url}" style="display:inline-block;margin:24px 0;padding:12px 28px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none;font-weight:700">
            Verify Email →
          </a>
          <p style="color:#9ca3af;font-size:12px">Link expires in 24 hours. If you did not create an account, ignore this email.</p>
        </div>
      `,
    });
  }

  async sendPasswordResetEmail(to: string, name: string, token: string, frontendUrl: string): Promise<void> {
    const url = `${frontendUrl}/reset-password?token=${token}`;
    await this.send({
      to,
      subject: 'Reset your OmniSkill Center password',
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:32px">
          <h2 style="color:#0f1f4a">Password Reset</h2>
          <p style="color:#374151">Hi ${name}, we received a request to reset your password.</p>
          <a href="${url}" style="display:inline-block;margin:24px 0;padding:12px 28px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none;font-weight:700">
            Reset Password →
          </a>
          <p style="color:#9ca3af;font-size:12px">Link expires in 1 hour. If you did not request a password reset, ignore this email.</p>
        </div>
      `,
    });
  }

  async sendWelcomeEmail(to: string, name: string): Promise<void> {
    await this.send({
      to,
      subject: 'Welcome to OmniSkill Center 🚀',
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:32px">
          <h2 style="color:#0f1f4a">You're all set, ${name}! 🎉</h2>
          <p style="color:#374151">Your account is verified. Start learning English and programming today.</p>
          <p style="color:#374151">🔥 Keep your daily streak going, earn XP, and climb the leaderboard!</p>
        </div>
      `,
    });
  }
}

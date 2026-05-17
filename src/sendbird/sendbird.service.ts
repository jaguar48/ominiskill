import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * SendbirdService — manages chat channels between students and teachers.
 * Uses Sendbird Platform API v3.
 *
 * Responsibilities:
 *  - Create/get a user on Sendbird when they register
 *  - Create a 1-on-1 channel when a booking is confirmed
 *  - Send system messages (lesson reminders, booking confirmations)
 */
@Injectable()
export class SendbirdService {
  private readonly logger = new Logger(SendbirdService.name);
  private readonly baseUrl: string;
  private readonly headers: Record<string, string>;

  constructor(private readonly config: ConfigService) {
    const appId = this.config.get<string>('sendbird.appId');
    this.baseUrl = `https://api-${appId}.sendbird.com/v3`;
    this.headers = {
      'Content-Type': 'application/json',
      'Api-Token': this.config.get<string>('sendbird.apiToken'),
    };
  }

  // ── User management ───────────────────────────────────────────────────────

  async createOrUpdateUser(
    userId: string,
    nickname: string,
    profileUrl?: string,
  ): Promise<void> {
    try {
      // Try to update first (user may already exist)
      await this.request('PUT', `/users/${userId}`, {
        nickname,
        profile_url: profileUrl || '',
      });
    } catch {
      // Create if update fails (user doesn't exist)
      await this.request('POST', '/users', {
        user_id: userId,
        nickname,
        profile_url: profileUrl || '',
        issue_access_token: false,
      });
    }
    this.logger.log(`Sendbird user synced: ${userId}`);
  }

  async getUserToken(userId: string): Promise<string> {
    const data = await this.request('POST', `/users/${userId}/token`, {});
    return data.token;
  }

  // ── Channels ──────────────────────────────────────────────────────────────

  /**
   * Creates or retrieves a group channel between a student and teacher.
   * Channel URL is deterministic: sorted user IDs joined by underscore.
   */
  async getOrCreateChannel(
    studentId: string,
    teacherId: string,
    channelName: string,
  ): Promise<{ channelUrl: string; name: string }> {
    const channelUrl = this.buildChannelUrl(studentId, teacherId);

    try {
      // Check if channel already exists
      const existing = await this.request('GET', `/group_channels/${channelUrl}`);
      return { channelUrl: existing.channel_url, name: existing.name };
    } catch {
      // Create new channel
      const channel = await this.request('POST', '/group_channels', {
        channel_url: channelUrl,
        name: channelName,
        user_ids: [studentId, teacherId],
        is_distinct: true,
        is_super: false,
      });
      this.logger.log(`Channel created: ${channelUrl}`);
      return { channelUrl: channel.channel_url, name: channel.name };
    }
  }

  async sendSystemMessage(
    channelUrl: string,
    message: string,
  ): Promise<void> {
    await this.request('POST', `/group_channels/${channelUrl}/messages`, {
      message_type: 'ADMM',
      message,
    });
  }

  async getChannelMessages(
    channelUrl: string,
    limit = 30,
  ): Promise<any[]> {
    const data = await this.request(
      'GET',
      `/group_channels/${channelUrl}/messages?message_ts=${Date.now()}&prev_limit=${limit}`,
    );
    return data.messages || [];
  }

  async getMyChannels(userId: string): Promise<any[]> {
    const data = await this.request(
      'GET',
      `/users/${userId}/my_group_channels?order=latest_last_message&show_member=true&limit=20`,
    );
    return data.channels || [];
  }

  // ── Notifications (system messages) ──────────────────────────────────────

  async notifyBookingConfirmed(
    studentId: string,
    teacherId: string,
    lessonTitle: string,
    scheduledAt: Date,
  ): Promise<void> {
    const channelUrl = this.buildChannelUrl(studentId, teacherId);
    try {
      await this.sendSystemMessage(
        channelUrl,
        `📅 Lesson confirmed: "${lessonTitle}" on ${scheduledAt.toLocaleString()}`,
      );
    } catch (err) {
      this.logger.warn(`Could not send booking notification: ${err.message}`);
    }
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private buildChannelUrl(userA: string, userB: string): string {
    return [userA, userB].sort().join('_omniskill_');
  }

  private async request(method: string, path: string, body?: object): Promise<any> {
    const url = `${this.baseUrl}${path}`;
    const res = await fetch(url, {
      method,
      headers: this.headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new BadRequestException(
        err.message || `Sendbird error: ${res.status}`,
      );
    }

    return res.json().catch(() => ({}));
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as axios from 'axios';

const http = (axios as any).default || axios;

@Injectable()
export class DailyService {
  private readonly logger = new Logger(DailyService.name);
  private readonly apiKey: string;
  private readonly domain: string;
  private readonly baseUrl = 'https://api.daily.co/v1';

  constructor(private config: ConfigService) {
    this.apiKey = this.config.get<string>('DAILY_API_KEY') || '';
    this.domain = this.config.get<string>('DAILY_DOMAIN') || '';
  }

  private get headers() {
    return {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
    };
  }

  async createRoom(lessonId: string, scheduledAt: Date, durationMin = 50): Promise<string> {
    try {
      const exp = Math.floor(scheduledAt.getTime() / 1000) + durationMin * 60 + 3600;
      const res = await http.post(
        `${this.baseUrl}/rooms`,
        {
          name: `omniskill-${lessonId}`,
          privacy: 'private',
          properties: {
            exp,
            enable_chat: true,
            enable_screenshare: true,
            max_participants: 5,
            enable_knocking: true,
            start_video_off: false,
            start_audio_off: false,
          },
        },
        { headers: this.headers }
      );
      const roomUrl = res.data.url;
      this.logger.log(`Created Daily.co room: ${roomUrl}`);
      return roomUrl;
    } catch (err) {
      this.logger.error('Failed to create Daily.co room', err?.response?.data || err.message);
      return `https://meet.jit.si/omniskill-${lessonId}`;
    }
  }

  async createToken(roomName: string, userName: string, isOwner = false): Promise<string> {
    try {
      const res = await http.post(
        `${this.baseUrl}/meeting-tokens`,
        {
          properties: {
            room_name: roomName,
            user_name: userName,
            is_owner: isOwner,
          },
        },
        { headers: this.headers }
      );
      return res.data.token;
    } catch (err) {
      this.logger.error('Failed to create Daily.co token', err?.response?.data || err.message);
      return '';
    }
  }

  async deleteRoom(roomName: string): Promise<void> {
    try {
      await http.delete(`${this.baseUrl}/rooms/${roomName}`, { headers: this.headers });
    } catch (err) {
      this.logger.warn('Failed to delete Daily.co room', err?.response?.data || err.message);
    }
  }

  async getRoom(roomName: string): Promise<any> {
    try {
      const res = await http.get(`${this.baseUrl}/rooms/${roomName}`, { headers: this.headers });
      return res.data;
    } catch {
      return null;
    }
  }
}
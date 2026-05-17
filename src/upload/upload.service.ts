import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuid } from 'uuid';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_DOC_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'video/mp4',
  'video/webm',
];

@Injectable()
export class UploadService {
  private readonly uploadPath: string;
  private readonly appUrl: string;

  constructor(private readonly config: ConfigService) {
    this.uploadPath = this.config.get<string>('upload.uploadPath', './uploads');
    this.appUrl = this.config.get<string>('appUrl', 'http://localhost:3000');
    this.ensureDirs();
  }

  async uploadAvatar(
    file: Express.Multer.File,
    userId: string,
  ): Promise<{ url: string }> {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, WebP and GIF images are allowed');
    }

    const ext = path.extname(file.originalname) || '.jpg';
    const filename = `avatar_${userId}_${uuid()}${ext}`;
    const dir = path.join(this.uploadPath, 'avatars');
    this.ensureDir(dir);

    const filepath = path.join(dir, filename);
    fs.writeFileSync(filepath, file.buffer);

    return { url: `${this.appUrl}/uploads/avatars/${filename}` };
  }

  async uploadMaterial(
    file: Express.Multer.File,
    teacherId: string,
  ): Promise<{ url: string; originalName: string; mimeType: string; size: number }> {
    const maxSize = this.config.get<number>('upload.maxFileSize', 5242880);
    if (file.size > maxSize) {
      throw new BadRequestException(`File too large. Max size: ${maxSize / 1024 / 1024}MB`);
    }

    const allowed = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOC_TYPES];
    if (!allowed.includes(file.mimetype)) {
      throw new BadRequestException('File type not allowed');
    }

    const ext = path.extname(file.originalname);
    const filename = `material_${teacherId}_${uuid()}${ext}`;
    const dir = path.join(this.uploadPath, 'materials');
    this.ensureDir(dir);

    const filepath = path.join(dir, filename);
    fs.writeFileSync(filepath, file.buffer);

    return {
      url: `${this.appUrl}/uploads/materials/${filename}`,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  private ensureDirs(): void {
    this.ensureDir(this.uploadPath);
    this.ensureDir(path.join(this.uploadPath, 'avatars'));
    this.ensureDir(path.join(this.uploadPath, 'materials'));
  }

  private ensureDir(dir: string): void {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }
}

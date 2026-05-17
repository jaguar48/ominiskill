import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CertificatesService {
  constructor(private readonly prisma: PrismaService) {}

  async issue(userId: string, courseTitle: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.certificate.create({
      data: { userId, courseTitle },
      include: { user: { select: { firstName: true, lastName: true, email: true } } },
    });
  }

  async getMyCertificates(userId: string) {
    return this.prisma.certificate.findMany({
      where: { userId },
      orderBy: { issuedAt: 'desc' },
    });
  }

  async verify(verifyCode: string) {
    const cert = await this.prisma.certificate.findUnique({
      where: { verifyCode },
      include: {
        user: { select: { firstName: true, lastName: true } },
      },
    });
    if (!cert) throw new NotFoundException('Certificate not found or invalid code');
    return cert;
  }
}

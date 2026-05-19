import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SubmitVerificationDto } from './dto/submit-verification.dto';
import { ReviewVerificationDto, ReviewAction } from './dto/review-verification.dto';
import { VerificationStatus } from '@prisma/client';

@Injectable()
export class TeacherVerificationService {
  constructor(private prisma: PrismaService) {}

  // ── Teacher: submit or update verification application ───
  async submit(userId: string, dto: SubmitVerificationDto) {
    const profile = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      include: { verification: true },
    });
    if (!profile) throw new NotFoundException('Teacher profile not found. Please create a profile first.');

    // Cannot resubmit if approved
    if (profile.verification?.status === VerificationStatus.APPROVED) {
      throw new BadRequestException('Your verification is already approved.');
    }

    // Cannot resubmit if under review
    if (profile.verification?.status === VerificationStatus.UNDER_REVIEW) {
      throw new BadRequestException('Your application is currently under review.');
    }

    const data = {
      fullName:        dto.fullName,
      bio:             dto.bio,
      teachingExp:     dto.teachingExp,
      certificates:    dto.certificates  || [],
      governmentId:    dto.governmentId  || null,
      demoVideoUrl:    dto.demoVideoUrl  || null,
      qualifications:  dto.qualifications || null,
      languages:       dto.languages,
      specializations: dto.specializations,
      status:          VerificationStatus.PENDING,
      rejectionReason: null,
      adminNotes:      null,
      reviewedBy:      null,
      reviewedAt:      null,
    };

    if (profile.verification) {
      return this.prisma.teacherVerification.update({
        where: { teacherProfileId: profile.id },
        data,
      });
    }

    return this.prisma.teacherVerification.create({
      data: { ...data, teacherProfileId: profile.id },
    });
  }

  // ── Teacher: get own verification status ─────────────────
  async getMyStatus(userId: string) {
    const profile = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      include: { verification: true },
    });
    if (!profile) throw new NotFoundException('Teacher profile not found.');
    return profile.verification || null;
  }

  // ── Admin: list all verifications ────────────────────────
  async listAll(page = 1, status?: VerificationStatus) {
    const limit = 20;
    const skip = (page - 1) * limit;
    const where = status ? { status } : {};

    const [data, total] = await Promise.all([
      this.prisma.teacherVerification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { submittedAt: 'desc' },
        include: {
          teacherProfile: {
            include: { user: { select: { id:true, firstName:true, lastName:true, email:true, avatarUrl:true } } },
          },
        },
      }),
      this.prisma.teacherVerification.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  // ── Admin: get one verification by teacherProfileId ──────
  async getOne(teacherProfileId: string) {
    const v = await this.prisma.teacherVerification.findUnique({
      where: { teacherProfileId },
      include: {
        teacherProfile: {
          include: { user: { select: { id:true, firstName:true, lastName:true, email:true, avatarUrl:true } } },
        },
      },
    });
    if (!v) throw new NotFoundException('Verification application not found.');
    return v;
  }

  // ── Admin: review (approve / reject / mark under review) ─
  async review(teacherProfileId: string, adminUserId: string, dto: ReviewVerificationDto) {
    const v = await this.prisma.teacherVerification.findUnique({ where: { teacherProfileId } });
    if (!v) throw new NotFoundException('Verification application not found.');

    let newStatus: VerificationStatus;
    switch (dto.action) {
      case ReviewAction.APPROVE:      newStatus = VerificationStatus.APPROVED;      break;
      case ReviewAction.REJECT:       newStatus = VerificationStatus.REJECTED;      break;
      case ReviewAction.UNDER_REVIEW: newStatus = VerificationStatus.UNDER_REVIEW;  break;
    }

    if (dto.action === ReviewAction.REJECT && !dto.rejectionReason) {
      throw new BadRequestException('Rejection reason is required when rejecting.');
    }

    // Update verification record
    const updated = await this.prisma.teacherVerification.update({
      where: { teacherProfileId },
      data: {
        status:          newStatus,
        rejectionReason: dto.rejectionReason || null,
        adminNotes:      dto.adminNotes      || null,
        reviewedBy:      adminUserId,
        reviewedAt:      new Date(),
      },
    });

    // If approved — mark teacher as verified
    if (dto.action === ReviewAction.APPROVE) {
      await this.prisma.teacherProfile.update({
        where: { id: teacherProfileId },
        data:  { isVerified: true },
      });
    }

    // If rejected — mark as not verified
    if (dto.action === ReviewAction.REJECT) {
      await this.prisma.teacherProfile.update({
        where: { id: teacherProfileId },
        data:  { isVerified: false },
      });
    }

    return updated;
  }
}
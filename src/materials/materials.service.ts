import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMaterialDto } from './dto/create-material.dto';

@Injectable()
export class MaterialsService {
  constructor(private readonly prisma: PrismaService) {}

  async createMaterial(userId: string, dto: CreateMaterialDto) {
    const teacher = await this.prisma.teacherProfile.findUnique({ where: { userId } });
    if (!teacher) throw new NotFoundException('Teacher profile required');

    return this.prisma.material.create({
      data: {
        teacherId:   teacher.id,
        courseId:    dto.courseId,
        title:       dto.title,
        description: dto.description,
        type:        dto.type as any,
        url:         dto.url,
      },
    });
  }

  async getMyMaterials(userId: string, courseId?: string) {
    const teacher = await this.prisma.teacherProfile.findUnique({ where: { userId } });
    if (!teacher) throw new NotFoundException('Teacher profile not found');

    return this.prisma.material.findMany({
      where: {
        teacherId: teacher.id,
        ...(courseId ? { courseId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        course: { select: { id: true, title: true } },
      },
    });
  }

  async getCourseMaterials(courseId: string) {
    return this.prisma.material.findMany({
      where: { courseId, isPublic: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateMaterial(materialId: string, userId: string, data: Partial<CreateMaterialDto>) {
    const material = await this.prisma.material.findUnique({
      where: { id: materialId },
      include: { teacher: true },
    });
    if (!material) throw new NotFoundException('Material not found');
    if (material.teacher.userId !== userId) throw new ForbiddenException('Not your material');

    return this.prisma.material.update({ where: { id: materialId }, data });
  }

  async deleteMaterial(materialId: string, userId: string): Promise<void> {
    const material = await this.prisma.material.findUnique({
      where: { id: materialId },
      include: { teacher: true },
    });
    if (!material) throw new NotFoundException('Material not found');
    if (material.teacher.userId !== userId) throw new ForbiddenException('Not your material');

    await this.prisma.material.delete({ where: { id: materialId } });
  }

  async togglePublic(materialId: string, userId: string) {
    const material = await this.prisma.material.findUnique({
      where: { id: materialId },
      include: { teacher: true },
    });
    if (!material) throw new NotFoundException('Material not found');
    if (material.teacher.userId !== userId) throw new ForbiddenException('Not your material');

    return this.prisma.material.update({
      where: { id: materialId },
      data: { isPublic: !material.isPublic },
    });
  }
}

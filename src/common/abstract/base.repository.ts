import { PrismaService } from '../../prisma/prisma.service';

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

/**
 * BaseRepository — generic data access layer.
 * All domain repositories extend this; they never touch PrismaClient directly
 * in the service layer.
 */
export abstract class BaseRepository<T> {
  protected abstract readonly modelName: string;

  constructor(protected readonly prisma: PrismaService) {}

  protected get model(): any {
    return (this.prisma as any)[this.modelName];
  }

  async findAll(
    page = 1,
    pageSize = 20,
    where: object = {},
    include: object = {},
    orderBy: object = { createdAt: 'desc' },
  ): Promise<PaginatedResult<T>> {
    const skip = (page - 1) * pageSize;
    const [data, total] = await Promise.all([
      this.model.findMany({ where, include, orderBy, skip, take: pageSize }),
      this.model.count({ where }),
    ]);
    const totalPages = Math.ceil(total / pageSize);
    return {
      data,
      meta: { total, page, pageSize, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async findById(id: string, include: object = {}): Promise<T | null> {
    return this.model.findUnique({ where: { id }, include });
  }

  async findOne(where: object, include: object = {}): Promise<T | null> {
    return this.model.findFirst({ where, include });
  }

  async create(data: object, include: object = {}): Promise<T> {
    return this.model.create({ data, include });
  }

  async update(id: string, data: object, include: object = {}): Promise<T> {
    return this.model.update({ where: { id }, data, include });
  }

  async delete(id: string): Promise<T> {
    return this.model.delete({ where: { id } });
  }

  async count(where: object = {}): Promise<number> {
    return this.model.count({ where });
  }

  async exists(where: object): Promise<boolean> {
    const count = await this.model.count({ where });
    return count > 0;
  }
}

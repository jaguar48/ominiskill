import { NotFoundException } from '@nestjs/common';
import { BaseRepository, PaginatedResult } from './base.repository';

export abstract class BaseService<T, R extends BaseRepository<T>> {
  constructor(protected readonly repository: R) {}

  async findAll(page = 1, pageSize = 20): Promise<PaginatedResult<T>> {
    return this.repository.findAll(page, pageSize);
  }

  async findById(id: string): Promise<T> {
    const entity = await this.repository.findById(id);
    if (!entity) throw new NotFoundException(`Resource with id "${id}" not found`);
    return entity;
  }

  async remove(id: string): Promise<void> {
    await this.findById(id);
    await this.repository.delete(id);
  }
}

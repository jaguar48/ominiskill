import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards,
  HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { MaterialsService } from './materials.service';
import { CreateMaterialDto } from './dto/create-material.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@ApiTags('materials')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller({ path: 'materials', version: '1' })
export class MaterialsController {
  constructor(private readonly materialsService: MaterialsService) {}

  @ApiBearerAuth('access-token')
  @Post()
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: '[Teacher] Add a material (after uploading file)' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateMaterialDto) {
    return this.materialsService.createMaterial(userId, dto);
  }

  @ApiBearerAuth('access-token')
  @Get('mine')
  @Roles(Role.TEACHER)
  @ApiOperation({ summary: '[Teacher] Get my materials' })
  mine(@CurrentUser('id') userId: string, @Query('courseId') courseId?: string) {
    return this.materialsService.getMyMaterials(userId, courseId);
  }

  @Public()
  @Get('course/:courseId')
  @ApiOperation({ summary: 'Get public materials for a course' })
  forCourse(@Param('courseId') courseId: string) {
    return this.materialsService.getCourseMaterials(courseId);
  }

  @ApiBearerAuth('access-token')
  @Patch(':id')
  @Roles(Role.TEACHER)
  @ApiOperation({ summary: '[Teacher] Update material' })
  update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: Partial<CreateMaterialDto>,
  ) {
    return this.materialsService.updateMaterial(id, userId, dto);
  }

  @ApiBearerAuth('access-token')
  @Patch(':id/toggle-public')
  @Roles(Role.TEACHER)
  @ApiOperation({ summary: '[Teacher] Toggle material visibility' })
  togglePublic(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.materialsService.togglePublic(id, userId);
  }

  @ApiBearerAuth('access-token')
  @Delete(':id')
  @Roles(Role.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '[Teacher] Delete a material' })
  delete(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.materialsService.deleteMaterial(id, userId);
  }
}

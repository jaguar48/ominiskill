import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { EarningsService } from './earnings.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@ApiTags('earnings')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller({ path: 'earnings', version: '1' })
export class EarningsController {
  constructor(private readonly earningsService: EarningsService) {}

  @Get('me')
  @Roles(Role.TEACHER)
  @ApiOperation({ summary: '[Teacher] My earnings, transactions and monthly chart' })
  myEarnings(@CurrentUser('id') userId: string) {
    return this.earningsService.getMyEarnings(userId);
  }

  @Get('admin/overview')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '[Admin] Platform revenue overview' })
  adminOverview() {
    return this.earningsService.getAdminEarningsOverview();
  }
}

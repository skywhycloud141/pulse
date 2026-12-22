import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { CreateMonitorDto } from './dto/create-monitor.dto';
import { UpdateMonitorDto } from './dto/update-monitor.dto';
import { MonitorsService } from './monitors.service';

type AuthenticatedRequest = Request & {
  user: { userId: string };
};

@Controller('monitors')
@UseGuards(AuthGuard('jwt'))
export class MonitorsController {
  constructor(private readonly monitorsService: MonitorsService) {}

  @Post()
  create(@Body() dto: CreateMonitorDto, @Req() req: AuthenticatedRequest) {
    return this.monitorsService.create(req.user.userId, dto);
  }

  @Get()
  findAll(@Req() req: AuthenticatedRequest) {
    return this.monitorsService.findAll(req.user.userId);
  }

  @Get(':id/logs')
  findLogs(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.monitorsService.findLogs(id, req.user.userId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.monitorsService.remove(id, req.user.userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateMonitorDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.monitorsService.update(id, req.user.userId, dto);
  }

  @Get(':id/stats')
  getStats(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
    @Query('hours', new ParseIntPipe({ optional: true })) hours?: number,
  ){
    return this.monitorsService.getStats(id, req.user.userId, hours);
  }
}

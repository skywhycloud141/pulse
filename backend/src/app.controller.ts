import { Controller, Get, UseGuards } from '@nestjs/common';
import { AppService } from './app.service';
import { Roles } from './auth/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from './auth/guards/jwt.guard';
import { RolesGuard } from './auth/guards/roles.guard';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Roles([Role.ADMIN,Role.USER])
  @UseGuards(JwtAuthGuard,RolesGuard)
  getHello(): string {
    return this.appService.getHello();
  }
}

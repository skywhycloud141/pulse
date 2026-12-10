import { Module } from '@nestjs/common';
import { MonitorsService } from './monitors.service';
import { MonitorsController } from './monitors.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  controllers: [MonitorsController],
  providers: [MonitorsService],
  imports: [PrismaModule]
})
export class MonitorsModule {}

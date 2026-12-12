import { Module } from '@nestjs/common';
import { MonitorsService } from './monitors.service';
import { MonitorsController } from './monitors.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { BullModule } from '@nestjs/bullmq';
import { MonitorCheckProcessor } from './monitor-check.processor';

@Module({
  controllers: [MonitorsController],
  providers: [MonitorsService,MonitorCheckProcessor],
  imports: [PrismaModule, BullModule.registerQueue({
    name:'monitor-checks'
  })]
})
export class MonitorsModule {}

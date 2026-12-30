import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { MonitorsModule } from './monitors/monitors.module';
import { BullModule } from '@nestjs/bullmq'
import { EventsModule } from './events/events.module';
@Module({
  imports: [PrismaModule, AuthModule, MonitorsModule, BullModule.forRoot({
    connection: {
      host:'localhost',
      port:6379
    }
  }), EventsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

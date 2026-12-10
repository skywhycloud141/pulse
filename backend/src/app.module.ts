import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { MonitorsModule } from './monitors/monitors.module';

@Module({
  imports: [PrismaModule, AuthModule, MonitorsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { EventsGateway } from './events.gateway';
import { JwtModule } from '@nestjs/jwt';

@Module({
  providers: [EventsGateway],
  imports: [JwtModule.register({})],
  exports: [EventsGateway]
})
export class EventsModule {}

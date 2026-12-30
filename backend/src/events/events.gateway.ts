import { JwtService } from '@nestjs/jwt';
import { OnGatewayConnection, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import {Server,Socket} from 'socket.io'
import 'dotenv/config';

@WebSocketGateway()
export class EventsGateway implements OnGatewayConnection {
  @WebSocketServer()
  server:Server
  constructor(private jwt:JwtService){}
  async handleConnection(client: Socket) {
    const token = client.handshake.headers.authorization?.replace('Bearer ', '');
    if(!token){
      return client.disconnect();
    }
    try {
      const payload = await this.jwt.verifyAsync(token,{secret:process.env.ACCESS_TOKEN_SECRET})
      await client.join(`user:${payload.sub}`)
    } catch (error) {
      client.disconnect();
    }
  }
  sendToUser(userId:string, event:string, data:unknown){
    this.server.to(`user:${userId}`).emit(event,data)
  }
}

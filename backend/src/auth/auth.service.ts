import 'dotenv/config';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto, userAgent?: string) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existingUser) {
      throw new ConflictException('Пользователь с таким email уже существует');
    }

    const password = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: { email: dto.email, password },
    });
    const tokens = await this.createSessionAndTokens(
      user.id,
      user.email,
      user.role,
      userAgent,
    );

    return {
      user: { id: user.id, email: user.email, role: user.role },
      ...tokens,
    };
  }

  async login(dto: LoginDto, userAgent?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    const tokens = await this.createSessionAndTokens(
      user.id,
      user.email,
      user.role,
      userAgent,
    );
    return {
      user: { id: user.id, email: user.email, role: user.role },
      ...tokens,
    };
  }
  async logout(refreshToken:string){
    let payload: { sessionId:string };
    
    try {
      payload = await this.jwt.verifyAsync(refreshToken, {
        secret: process.env.REFRESH_TOKEN_SECRET!,
      })
    } catch {
      throw new UnauthorizedException("invalid refresh token")
    }

    await this.prisma.refreshSession.deleteMany({
      where: {id: payload.sessionId},
    });

    return {message: 'Выход выполнен'}
  }

  async logoutAll(userId:string){
    await this.prisma.refreshSession.deleteMany({
      where: {userId},
    });

    return{message: 'Выполнен выход со всех устройств'}
  }

  private async createSessionAndTokens(
    userId: string,
    email: string,
    role: Role,
    userAgent?: string,
  ) {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    const session = await this.prisma.refreshSession.create({
      data: {
        userId,
        userAgent,
        expiresAt,
        tokenHash: '',
      },
    });
    const accessToken = this.jwt.sign(
      {
        sub: userId,
        email: email,
        role: role,
      },
      {
        secret: process.env.ACCESS_TOKEN_SECRET!,
        expiresIn: '15m', // .env
      },
    );
    const refreshToken = this.jwt.sign(
      {
        sub: userId,
        sessionId: session.id,
      },
      {
        secret: process.env.REFRESH_TOKEN_SECRET!,
        expiresIn: '7d',
      },
    );
    const tokenHash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.refreshSession.update({
      where: {
        id: session.id,
      },
      data: { tokenHash },
    });
    return {
      accessToken,
      refreshToken,
    };
  }
  async refreshTokens(refreshToken: string, userAgent?: string) {
    let payload: { sub: string; sessionId: string };
    try {
      payload = await this.jwt.verifyAsync(refreshToken, {
        secret: process.env.REFRESH_TOKEN_SECRET!,
      });
    } catch (error) {
      throw new UnauthorizedException('Nonvalid refresh token');
    }

    const session = await this.prisma.refreshSession.findUnique({
      where: {
        id: payload.sessionId,
      },
      include: {
        user: true,
      },
    });
    if (!session) {
      await this.prisma.refreshSession.deleteMany({
        where: {
          userId: payload.sub,
        },
      });
      throw new ForbiddenException('Try auth again');
    }
    const isTokenValid = await bcrypt.compare(refreshToken, session.tokenHash);
    if (!isTokenValid) {
      await this.prisma.refreshSession.delete({
        where: {
          id: session.id,
        },
      });
      throw new ForbiddenException('token is invalid');
    }
    await this.prisma.refreshSession.delete({
      where: {
        id: session.id,
      },
    });
    return this.createSessionAndTokens(
      session.user.id,
      session.user.email,
      session.user.role,
      userAgent,
    );
  }

  getActiveSessions(userId: string) {
    return this.prisma.refreshSession.findMany({
      where: {
        userId,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        userAgent: true,
        createdAt: true,
        expiresAt: true,
      },
    });
  }
}

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt'
import { Role } from '@prisma/client';
import bcrypt from "bcrypt"
import { ref } from 'process';

@Injectable()
export class AuthService {
    constructor(private prisma:PrismaService, private jwt:JwtService){}
    private async createSessionAndTokens(userId:string, email:string, role:Role, userAgent?:string){
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate()+7);
        const session = await this.prisma.refreshSession.create({
            data:{
                userId,
                userAgent,
                expiresAt,
                tokenHash:''
            }
        })
        const accessToken = this.jwt.sign({
            sub:userId,
            email:email,
            role:role
        },{
            secret:"jsjdjdsjds67a",
            expiresIn:'15m' // .env
        }, );
        const refreshToken = this.jwt.sign({
            sub:userId,
            sessionId:session.id,

        },{
            secret:"osdsdj123s",
            expiresIn:'7d'
        })
        const tokenHash = await bcrypt.hash(refreshToken,10)
        await this.prisma.refreshSession.update({
            where:{
                id:session.id
            },
            data:{tokenHash}
        })
        return {
            accessToken,refreshToken
        }
    }

}

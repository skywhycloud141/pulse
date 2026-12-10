import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMonitorDto } from './dto/create-monitor.dto';
import { UpdateMonitorDto } from './dto/update-monitor.dto';

@Injectable()
export class MonitorsService {
    constructor(private prisma:PrismaService){}
    create(userId:string,dto:CreateMonitorDto){
        return this.prisma.monitor.create({
            data:{
                ...dto,userId
            }
        });
    }
    findAll(userId:string){
        return this.prisma.monitor.findMany({
            where:{
                userId
            }
        })
    }    
    async remove(id:string,userId:string){
        const monitor = await this.prisma.monitor.findFirst({
            where:{
                id,userId
            }
        })
        if(!monitor){
            throw new NotFoundException("Monitor is not found")
        }
        return this.prisma.monitor.delete({
            where:{id}
        })
    }

    async update(id: string, userId: string, dto: UpdateMonitorDto) {
        const monitor = await this.prisma.monitor.findFirst({
            where: { id, userId },
        });
        if (!monitor) {
            throw new NotFoundException("Monitor is not found");
        }

        return this.prisma.monitor.update({
            where: { id },
            data: dto,
        });
    }
}

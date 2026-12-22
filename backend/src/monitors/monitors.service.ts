import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMonitorDto } from './dto/create-monitor.dto';
import { UpdateMonitorDto } from './dto/update-monitor.dto';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';

@Injectable()
export class MonitorsService {
    constructor(private prisma:PrismaService,@InjectQueue('monitor-checks') private checkQueue:Queue){}
    async create(userId:string,dto:CreateMonitorDto){
        const monitor = await this.prisma.monitor.create({
            data:{
                ...dto,userId
            }
        });
        console.log("Check")
        await this.checkQueue.add('check-url', monitor);
        return monitor
    }
    findAll(userId:string){
        return this.prisma.monitor.findMany({
            where:{
                userId
            }
        })
    }    
    async findLogs(id: string, userId: string) {
        const monitor = await this.prisma.monitor.findFirst({
            where: { id, userId },
        });
        if (!monitor) {
            throw new NotFoundException("Monitor is not found");
        }

        return this.prisma.checkLog.findMany({
            where: { monitorId: id },
            orderBy: { createdAt: 'desc' },
            take: 20,
        });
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
        // BullMQ 6 uses Job Schedulers in place of the removed repeatable-job API.
        await this.checkQueue.removeJobScheduler(monitor.id);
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
    async getStats(id:string,userId:string,hours?:number){
        const monitor = await this.prisma.monitor.findFirst({
            where:{
                id,userId
            }
        })
        if(!monitor){
            throw new NotFoundException("Monitor is not found")
        }
        const since = hours === undefined
            ? undefined
            : new Date(Date.now() - hours * 60 * 60 * 1000);
        const checkWhere = {
            monitorId: id,
            ...(since ? { createdAt: { gte: since } } : {}),
        };
        const [totalChecks,successChecks,agg,openIncidents] = await Promise.all([
            this.prisma.checkLog.count({
                where: checkWhere,
            }),
            this.prisma.checkLog.count({
                where: { ...checkWhere, isSuccess: true },
            }),
            this.prisma.checkLog.aggregate({
                where: checkWhere,
                _avg:{
                    latencyMs:true
                }
            }),
            this.prisma.incedent.count({
                where: {
                    monitorId: id,
                    resolvedAt: null,
                },
            }),
        ])
        const uptimePercent = totalChecks>0
            ? Number(((successChecks/totalChecks)*100).toFixed(2))
            : 0
        return {
            monitorId:id,
            status:monitor.status,
            totalChecks,
            uptimePercent,
            avgLatencyMs:Math.round(agg._avg.latencyMs ?? 0),
            openIncidents,
        }
    }
}

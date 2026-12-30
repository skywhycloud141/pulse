import { WorkerHost } from "@nestjs/bullmq";
import { PrismaService } from "../prisma/prisma.service";
import { Job } from "bullmq";
import { Processor } from '@nestjs/bullmq'
import { EventsGateway } from "../events/events.gateway";

@Processor('monitor-checks')
export class MonitorCheckProcessor extends WorkerHost {
    constructor(private prisma:PrismaService,private EventsGateway:EventsGateway){
        super();
    }

    async process(job: Job<{
        id:string,
        url:string,
        method:string,
        expectedStatus:number
    }>){
        const start = performance.now();
        try {
            const response = await fetch(job.data.url,{method:job.data.method,redirect:'manual',signal:AbortSignal.timeout(10000)})
            const latency = Math.round(performance.now() - start)
            const isSuccess = response.status === job.data.expectedStatus
           const checkLog = await this.prisma.checkLog.create({
                data:{
                    monitorId:job.data.id,
                    statusCode:response.status,
                    latencyMs:latency,
                    isSuccess:isSuccess              
                },
                include:{
                    monitor:true
                }
            })
            await this.handleStateTransition(job.data.id, isSuccess, `HTTP ${response.status}`)
            this.EventsGateway.sendToUser(checkLog.monitor.userId,'check.completed', {
                monitorId:checkLog.monitor.id,
                statusCode:response.status,
                latencyMs:latency,
                isSuccess:isSuccess
            })
        } catch (error) {
            const latency = Math.round(performance.now() - start)
            const reason = error instanceof Error ? error.message : 'Monitor check failed'
            const checkLog = await this.prisma.checkLog.create({
                data:{
                    monitorId:job.data.id,
                    statusCode:null,
                    latencyMs:latency,
                    isSuccess:false,
                                  
                },
                include:{ monitor:true }
            })
            await this.handleStateTransition(job.data.id, false, reason)
            this.EventsGateway.sendToUser(checkLog.monitor.userId, 'check.completed', {
                monitorId: checkLog.monitor.id,
                statusCode: null,
                latencyMs: latency,
                isSuccess: false,
            })
        }

    }

    private async handleStateTransition(monitorId: string, isSuccess: boolean, reason: string) {
        const monitor = await this.prisma.monitor.findUnique({ where: { id: monitorId } })
        if (!monitor) return

        if (!isSuccess && monitor.status !== 'DOWN') {
            await this.prisma.monitor.update({ where: { id: monitorId }, data: { status: 'DOWN' } })
            await this.prisma.incedent.create({ data: { monitorId, reason } })
            this.EventsGateway.sendToUser(monitor.userId, 'incident.changed', {
                monitorId,
                type: 'OPENED',
                reason,
            })
            return
        }

        if (isSuccess && monitor.status === 'DOWN') {
            const incident = await this.prisma.incedent.findFirst({
                where: { monitorId, resolvedAt: null },
                orderBy: { startedAt: 'desc' },
            })
            if (!incident) return

            const resolvedAt = new Date()
            const durationSec = Math.max(0, Math.floor((resolvedAt.getTime() - incident.startedAt.getTime()) / 1000))
            await this.prisma.incedent.update({
                where: { id: incident.id },
                data: { resolvedAt, durationSec },
            })
            await this.prisma.monitor.update({ where: { id: monitorId }, data: { status: 'UP' } })
            this.EventsGateway.sendToUser(monitor.userId, 'incident.changed', {
                monitorId,
                type: 'RESOLVED',
                durationSec,
            })
        }
    }
}

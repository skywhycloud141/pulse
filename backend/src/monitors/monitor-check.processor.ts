import { WorkerHost } from "@nestjs/bullmq";
import { PrismaService } from "../prisma/prisma.service";
import { Job } from "bullmq";
import { Processor } from '@nestjs/bullmq'

@Processor('monitor-checks')
export class MonitorCheckProcessor extends WorkerHost {
    constructor(private prisma:PrismaService){
        super();
    }

    async process(job: Job<{
        monitorId:string,
        url:string,
        method:string,
        expectedStatus:number
    }>){
        const start = performance.now();
        try {
            const response = await fetch(job.data.url,{method:job.data.method})
            const latency = Math.round(performance.now() - start)
            const isSuccess = response.status === job.data.expectedStatus
            await this.prisma.checkLog.create({
                data:{
                    monitorId:job.data.monitorId,
                    statusCode:response.status,
                    latencyMs:latency,
                    isSuccess:isSuccess              
                }
            })
        } catch (error) {
            const latency = Math.round(performance.now() - start)

            await this.prisma.checkLog.create({
                data:{
                    monitorId:job.data.monitorId,
                    statusCode:null,
                    latencyMs:latency,
                    isSuccess:false,
                                  
                }
            })
        }

    }
}
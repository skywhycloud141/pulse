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
        id:string,
        url:string,
        method:string,
        expectedStatus:number
    }>){
        console.log('Start')
        const start = performance.now();
        try {
            console.log("await fetch")
            const response = await fetch(job.data.url,{method:job.data.method,redirect:'manual',signal:AbortSignal.timeout(10000)})
            console.log("Fetch success")
            const latency = Math.round(performance.now() - start)
            const isSuccess = response.status === job.data.expectedStatus
            console.log('Chech-log  create')
            await this.prisma.checkLog.create({
                data:{
                    monitorId:job.data.id,
                    statusCode:response.status,
                    latencyMs:latency,
                    isSuccess:isSuccess              
                }
            })
            console.log('success log')
            console.log('Задача принята')
        } catch (error) {
            const latency = Math.round(performance.now() - start)
            console.log(error)
            await this.prisma.checkLog.create({
                data:{
                    monitorId:job.data.id,
                    statusCode:null,
                    latencyMs:latency,
                    isSuccess:false,
                                  
                }
            })
        }

    }
}

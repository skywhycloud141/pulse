import { IsInt, IsOptional, IsString, IsUrl, Min } from "class-validator"

export class CreateMonitorDto {
    @IsString()
    name:string
    @IsUrl()
    url:string
    @IsInt()
    @IsOptional()
    @Min(30)
    intervalSec?:number = 60
}
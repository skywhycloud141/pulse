import { IsInt, IsOptional, IsString, IsUrl, Min, Validate } from "class-validator"
import { IsSafeUrlConstraint } from "../validators/is-safe-url.validator"

export class CreateMonitorDto {
    @IsString()
    name:string
    @IsUrl()
    @Validate(IsSafeUrlConstraint)
    url:string
    @IsInt()
    @IsOptional()
    @Min(30)
    intervalSec?:number = 60
}
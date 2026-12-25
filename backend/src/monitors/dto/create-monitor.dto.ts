import { IsInt, IsOptional, IsString, IsUrl, Min, Validate } from "class-validator"
import { IsSafeUrlConstraint } from "../validators/is-safe-url.validator"

export class CreateMonitorDto {
    @IsString()
    name:string
    @IsUrl()
    @Validate(IsSafeUrlConstraint, [], { message: 'URL must not resolve to a private or local address' })
    url:string
    @IsInt()
    @IsOptional()
    @Min(30)
    intervalSec?:number = 60
}

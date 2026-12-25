import { IsBoolean, IsInt, IsOptional, IsString, IsUrl, Min, Validate } from 'class-validator';
import { IsSafeUrlConstraint } from '../validators/is-safe-url.validator';

export class UpdateMonitorDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsUrl()
  @Validate(IsSafeUrlConstraint, [], { message: 'URL must not resolve to a private or local address' })
  url?: string;

  @IsOptional()
  @IsInt()
  @Min(30)
  intervalSec?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

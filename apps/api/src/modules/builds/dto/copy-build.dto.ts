import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CopyBuildDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;
}
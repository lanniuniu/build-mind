
import {
    IsDateString,
    IsOptional,
    IsString,
    MaxLength,
  } from 'class-validator';
  
  export class CopyGameVersionDto {
    @IsString()
    @MaxLength(50)
    version: string;
  
    @IsOptional()
    @IsString()
    @MaxLength(100)
    name?: string;
  
    @IsOptional()
    @IsString()
    description?: string;
  
    @IsOptional()
    @IsDateString()
    releasedAt?: string;
  }
  
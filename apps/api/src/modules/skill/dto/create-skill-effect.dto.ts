import {
    IsInt,
    IsOptional,
    IsString,
    MaxLength,
    Min,
  } from 'class-validator';
  
  export class CreateSkillEffectDto {
    @IsString()
    @MaxLength(50)
    effectType: string;
  
    @IsOptional()
    @IsString()
    @MaxLength(50)
    target?: string;
  
    @IsString()
    @MaxLength(100)
    value: string;
  
    @IsOptional()
    @IsString()
    @MaxLength(30)
    unit?: string;
  
    @IsOptional()
    @IsString()
    condition?: string;
  
    @IsOptional()
    @IsString()
    description?: string;
  
    @IsOptional()
    @IsInt()
    @Min(1)
    level?: number;
  
    @IsOptional()
    @IsInt()
    @Min(0)
    sortOrder?: number;
  }
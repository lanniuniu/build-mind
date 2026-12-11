import {
    IsArray,
    IsInt,
    IsOptional,
    IsString,
    MaxLength,
    Min,
    ValidateNested,
  } from 'class-validator';
  import { Type } from 'class-transformer';
  
  import { CreateSkillEffectDto } from './create-skill-effect.dto.js';
  import { CreateSkillPrerequisiteDto } from './create-skill-prerequisite.dto.js';
  
  export class CreateSkillDto {
    @IsString()
    @MaxLength(100)
    name: string;
  
    @IsString()
    @MaxLength(100)
    slug: string;
  
    @IsString()
    @MaxLength(50)
    category: string;
  
    @IsOptional()
    @IsString()
    @MaxLength(50)
    weaponType?: string;
  
    @IsOptional()
    @IsString()
    description?: string;
  
    @IsOptional()
    @IsString()
    @MaxLength(255)
    icon?: string;
  
    @IsOptional()
    @IsInt()
    @Min(1)
    maxLevel?: number;
  
    @IsOptional()
    @IsString()
    @MaxLength(500)
    source?: string;
  
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateSkillEffectDto)
    effects?: CreateSkillEffectDto[];
  
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateSkillPrerequisiteDto)
    prerequisites?: CreateSkillPrerequisiteDto[];
  }
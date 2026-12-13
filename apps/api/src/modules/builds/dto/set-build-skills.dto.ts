import {
    ArrayMaxSize,
    IsArray,
    IsInt,
    IsString,
    MaxLength,
    Min,
    ValidateNested,
  } from 'class-validator';
  import { Type } from 'class-transformer';
  
  export class BuildSkillItemDto {
    @IsString()
    @MaxLength(30)
    skillId: string;
  
    @IsInt()
    @Min(1)
    level: number;
  }
  
  export class SetBuildSkillsDto {
    @IsArray()
    @ArrayMaxSize(200)
    @ValidateNested({ each: true })
    @Type(() => BuildSkillItemDto)
    skills: BuildSkillItemDto[];
  }
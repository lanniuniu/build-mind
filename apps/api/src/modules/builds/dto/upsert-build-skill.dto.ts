import {
    IsInt,
    IsString,
    MaxLength,
    Min,
  } from 'class-validator';
  
  export class UpsertBuildSkillDto {
    @IsString()
    @MaxLength(30)
    skillId: string;
  
    @IsInt()
    @Min(1)
    level: number;
  }
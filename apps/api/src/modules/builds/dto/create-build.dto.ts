import {
    IsOptional,
    IsString,
    MaxLength,
  } from 'class-validator';
  
  export class CreateBuildDto {
    @IsString()
    @MaxLength(30)
    gameVersionId: string;
  
    @IsString()
    @MaxLength(100)
    name: string;
  
    @IsOptional()
    @IsString()
    description?: string;
  }
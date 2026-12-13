import {
    IsIn,
    IsOptional,
    IsString,
    MaxLength,
  } from 'class-validator';
  
  export class UpdateBuildDto {
    @IsOptional()
    @IsString()
    @MaxLength(100)
    name?: string;
  
    @IsOptional()
    @IsString()
    description?: string;
  
    @IsOptional()
    @IsIn(['draft', 'published', 'archived'])
    status?: 'draft' | 'published' | 'archived';
  }
import { IsOptional, IsString } from 'class-validator';

export class QueryGameDto {
  @IsOptional()
  @IsString()
  keyword?: string;
}
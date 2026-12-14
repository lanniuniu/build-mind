import { IsOptional, IsString, MaxLength } from 'class-validator';

export class RestoreBuildRevisionDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  changeSummary?: string;
}
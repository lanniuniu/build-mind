import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class EquipmentScalingDto {
  @IsString()
  @MaxLength(50)
  attribute: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  grade?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

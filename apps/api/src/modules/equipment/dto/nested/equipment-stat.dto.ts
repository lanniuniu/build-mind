import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class EquipmentStatDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsString()
  @MaxLength(100)
  value: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

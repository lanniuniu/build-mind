import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class EquipmentRequirementDto {
  @IsOptional()
  @IsString()
  @MaxLength(30)
  requirementType?: string;

  @IsString()
  @MaxLength(50)
  attribute: string;

  @IsInt()
  @Min(0)
  value: number;
}

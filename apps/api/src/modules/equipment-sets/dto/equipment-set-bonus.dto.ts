import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class EquipmentSetBonusDto {
  @IsInt()
  @Min(2)
  requiredCount: number;

  @IsString()
  @MaxLength(100)
  name: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  effectDefinitionId?: string | null;
}

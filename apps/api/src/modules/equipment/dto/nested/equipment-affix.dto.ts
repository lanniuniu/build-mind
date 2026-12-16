import { EquipmentAffixType } from '@/src/generated/prisma/client.js';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class EquipmentAffixDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  value?: string;

  @IsOptional()
  @IsEnum(EquipmentAffixType)
  type?: EquipmentAffixType;

  @IsOptional()
  @IsString()
  effectDefinitionId?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

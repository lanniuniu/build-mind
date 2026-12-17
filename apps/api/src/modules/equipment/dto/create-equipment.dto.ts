
import {
  EquipmentCategory,
  EquipmentRarity,
  EquipmentSlot,
  EquipmentStyle,
  EquipmentArmorType,
} from '@/src/generated/prisma/client.js';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import { EquipmentStatDto } from './nested/equipment-stat.dto.js';
import { EquipmentScalingDto } from './nested/equipment-scaling.dto.js';
import { EquipmentAffixDto } from './nested/equipment-affix.dto.js';
import { EquipmentRequirementDto } from './nested/equipment-requirement.dto.js';

export class CreateEquipmentDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsEnum(EquipmentCategory)
  category: EquipmentCategory;

  @IsEnum(EquipmentSlot)
  slot: EquipmentSlot;

  @IsOptional()
  @IsEnum(EquipmentRarity)
  rarity?: EquipmentRarity | null;

  @IsOptional()
  @IsEnum(EquipmentStyle)
  style?: EquipmentStyle;

  @IsOptional()
  @IsEnum(EquipmentArmorType)
  armorType?: EquipmentArmorType;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  weight?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  toughness?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  level?: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  icon?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  source?: string;

  @IsOptional()
  @IsBoolean()
  verified?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  breakValue?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  blockValue?: number;

  @IsOptional()
  @IsString()
  setId?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EquipmentStatDto)
  stats?: EquipmentStatDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EquipmentScalingDto)
  scalings?: EquipmentScalingDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EquipmentAffixDto)
  affixes?: EquipmentAffixDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EquipmentRequirementDto)
  requirements?: EquipmentRequirementDto[];
}

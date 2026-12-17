
import {
  EquipmentCategory,
  EquipmentRarity,
  EquipmentSlot,
  EquipmentAffixType,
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

export class ImportEquipmentStatDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsString()
  @MaxLength(100)
  value!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class ImportEquipmentScalingDto {
  @IsString()
  @MaxLength(50)
  attribute!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  grade?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class ImportEquipmentAffixDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  value?: string | null;

  @IsOptional()
  @IsEnum(EquipmentAffixType)
  type?: EquipmentAffixType;

  @IsOptional()
  @IsString()
  effectDefinitionCode?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class ImportEquipmentRequirementDto {
  @IsOptional()
  @IsString()
  @MaxLength(30)
  requirementType?: string;

  @IsString()
  @MaxLength(50)
  attribute!: string;

  @IsInt()
  @Min(0)
  value!: number;
}

export class ImportEquipmentItemDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsEnum(EquipmentCategory)
  category!: EquipmentCategory;

  @IsEnum(EquipmentSlot)
  slot!: EquipmentSlot;

  @IsOptional()
  @IsEnum(EquipmentRarity)
  rarity?: EquipmentRarity | null;

  @IsOptional()
  @IsEnum(EquipmentStyle)
  style?: EquipmentStyle | null;

  @IsOptional()
  @IsEnum(EquipmentArmorType)
  armorType?: EquipmentArmorType | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  weight?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  toughness?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  level?: number;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  icon?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  breakValue?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  blockValue?: number | null;

  // 导入时用于匹配套装名称
  @IsOptional()
  @IsString()
  @MaxLength(100)
  setName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  source?: string | null;

  @IsOptional()
  @IsBoolean()
  verified?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportEquipmentStatDto)
  stats?: ImportEquipmentStatDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportEquipmentScalingDto)
  scalings?: ImportEquipmentScalingDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportEquipmentAffixDto)
  affixes?: ImportEquipmentAffixDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportEquipmentRequirementDto)
  requirements?: ImportEquipmentRequirementDto[];
}

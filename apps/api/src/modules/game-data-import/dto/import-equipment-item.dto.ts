import {
  EquipmentCategory,
  EquipmentRarity,
  EquipmentSlot,
  EquipmentAffixType,
} from '@/src/generated/prisma/client.js';

import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import { Type } from 'class-transformer';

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

export class ImportEquipmentItemDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsEnum(EquipmentCategory)
  category!: EquipmentCategory;

  @IsEnum(EquipmentSlot)
  slot!: EquipmentSlot;

  @IsEnum(EquipmentRarity)
  rarity!: EquipmentRarity;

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
}

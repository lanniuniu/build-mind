import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_RARITIES,
  EQUIPMENT_SLOTS,
} from './query-equipment.dto.js';

export class CreateEquipmentStatDto {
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

export class CreateEquipmentAffixDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsString()
  description!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  value?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateEquipmentDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsIn(EQUIPMENT_CATEGORIES)
  category!: (typeof EQUIPMENT_CATEGORIES)[number];

  @IsIn(EQUIPMENT_SLOTS)
  slot!: (typeof EQUIPMENT_SLOTS)[number];

  @IsIn(EQUIPMENT_RARITIES)
  rarity!: (typeof EQUIPMENT_RARITIES)[number];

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
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => CreateEquipmentStatDto)
  stats?: CreateEquipmentStatDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => CreateEquipmentAffixDto)
  affixes?: CreateEquipmentAffixDto[];
}

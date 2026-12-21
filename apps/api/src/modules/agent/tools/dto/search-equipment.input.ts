import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_SLOTS,
  EQUIPMENT_RARITIES,
  EQUIPMENT_STYLES,
  EQUIPMENT_ARMOR_TYPES,
} from '@/src/modules/equipment/dto/query-equipment.dto.js';

export class SearchEquipmentInput {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  keyword?: string;

  @IsOptional()
  @IsIn(EQUIPMENT_CATEGORIES)
  category?: (typeof EQUIPMENT_CATEGORIES)[number];

  @IsOptional()
  @IsIn(EQUIPMENT_SLOTS)
  slot?: (typeof EQUIPMENT_SLOTS)[number];

  @IsOptional()
  @IsIn(EQUIPMENT_RARITIES)
  rarity?: (typeof EQUIPMENT_RARITIES)[number];

  @IsOptional()
  @IsIn(EQUIPMENT_STYLES)
  style?: (typeof EQUIPMENT_STYLES)[number];

  @IsOptional()
  @IsIn(EQUIPMENT_ARMOR_TYPES)
  armorType?: (typeof EQUIPMENT_ARMOR_TYPES)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  pageSize?: number = 12;
}

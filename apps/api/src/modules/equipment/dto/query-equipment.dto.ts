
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

export const EQUIPMENT_CATEGORIES = [
  'weapon',
  'armor',
  'accessory',
] as const;

export const EQUIPMENT_SLOTS = [
  'sword',
  'dual_swords',
  'spear',
  'helmet',
  'chest',
  'gloves',
  'legs',
  'boots',
  'accessory',
] as const;

export const EQUIPMENT_RARITIES = [
  'common',
  'rare',
  'epic',
  'legendary',
] as const;

export const EQUIPMENT_STYLES = [
  'samurai',
  'ninja',
] as const;

export const EQUIPMENT_ARMOR_TYPES = [
  'light',
  'medium',
  'heavy',
] as const;

export class QueryEquipmentDto {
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
  @Max(100)
  pageSize?: number = 12;
}

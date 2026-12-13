import {
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
  } from 'class-validator';
  
  const EQUIPMENT_SLOTS = [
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
  
  export class UpsertBuildEquipmentDto {
    @IsString()
    @MaxLength(30)
    equipmentId: string;
  
    @IsIn(EQUIPMENT_SLOTS)
    slot: (typeof EQUIPMENT_SLOTS)[number];
  
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(2)
    slotIndex?: number = 1;
  }
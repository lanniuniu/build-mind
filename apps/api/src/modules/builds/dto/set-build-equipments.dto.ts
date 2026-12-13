import {
    ArrayMaxSize,
    IsArray,
    IsIn,
    IsInt,
    IsString,
    Max,
    MaxLength,
    Min,
    ValidateNested,
  } from 'class-validator';
  import { Type } from 'class-transformer';
  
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
  
  export class BuildEquipmentItemDto {
    @IsString()
    @MaxLength(30)
    equipmentId: string;
  
    @IsIn(EQUIPMENT_SLOTS)
    slot: (typeof EQUIPMENT_SLOTS)[number];
  
    @IsInt()
    @Min(1)
    @Max(2)
    slotIndex: number = 1;
  }
  
  export class SetBuildEquipmentsDto {
    @IsArray()
    @ArrayMaxSize(20)
    @ValidateNested({ each: true })
    @Type(() => BuildEquipmentItemDto)
    equipments: BuildEquipmentItemDto[];
  }
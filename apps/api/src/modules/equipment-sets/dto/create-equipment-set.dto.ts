import {
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

import { EquipmentSetBonusDto } from './equipment-set-bonus.dto.js';

export class CreateEquipmentSetDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EquipmentSetBonusDto)
  bonuses?: EquipmentSetBonusDto[];
}

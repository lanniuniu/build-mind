import {
  IsArray,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import { Type } from 'class-transformer';

import { ImportEquipmentSetDto } from './import-equipment-set.dto.js';
import { ImportEquipmentItemDto } from './import-equipment-item.dto.js';

export class ImportEquipmentDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  source?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportEquipmentSetDto)
  sets?: ImportEquipmentSetDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportEquipmentItemDto)
  equipments?: ImportEquipmentItemDto[];
}

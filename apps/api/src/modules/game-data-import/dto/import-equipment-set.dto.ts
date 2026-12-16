import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import { Type } from 'class-transformer';

export class ImportEquipmentSetBonusDto {
  @IsInt()
  @Min(2)
  requiredCount!: number;

  @IsString()
  @MaxLength(100)
  name!: string;

  @IsString()
  description!: string;

  @IsOptional()
  @IsString()
  effectDefinitionCode?: string | null;
}

export class ImportEquipmentSetDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportEquipmentSetBonusDto)
  bonuses?: ImportEquipmentSetBonusDto[];
}

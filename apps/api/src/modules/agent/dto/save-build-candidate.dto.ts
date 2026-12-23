import {
    ArrayMaxSize,
    IsArray,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

import { BuildEquipmentItemDto } from '../../builds/dto/set-build-equipments.dto.js';

export class BuildCandidateInputDto {
  @IsString()
  @MaxLength(100)
  candidateId: string;

  @IsString()
  @MaxLength(30)
  gameVersionId: string;

  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => BuildEquipmentItemDto)
  equipments: BuildEquipmentItemDto[];
}

export class SaveBuildCandidateDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @ValidateNested()
  @Type(() => BuildCandidateInputDto)
  candidate: BuildCandidateInputDto;
}

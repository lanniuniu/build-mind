import { IsOptional, IsString, MaxLength } from 'class-validator';

export class SearchEquipmentSetsInput {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  keyword?: string;
}

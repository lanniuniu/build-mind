import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class GetEquipmentDetailInput {
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  equipmentId!: string;
}

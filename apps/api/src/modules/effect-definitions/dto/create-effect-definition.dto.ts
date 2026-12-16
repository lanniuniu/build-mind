import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateEffectDefinitionDto {
  @IsString()
  @MaxLength(100)
  code: string;

  @IsString()
  @MaxLength(100)
  name: string;

  @IsString()
  @MaxLength(50)
  category: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  source?: string;

  @IsOptional()
  @IsBoolean()
  verified?: boolean;
}

import { PartialType } from '@nestjs/mapped-types';
import { CreateEffectDefinitionDto } from './create-effect-definition.dto.js';

export class UpdateEffectDefinitionDto extends PartialType(
  CreateEffectDefinitionDto,
) {}

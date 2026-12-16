import { Module } from '@nestjs/common';
import { EffectDefinitionsController } from './effect-definitions.controller.js';
import { EffectDefinitionsService } from './effect-definitions.service.js';

@Module({
  controllers: [EffectDefinitionsController],
  providers: [EffectDefinitionsService],
})
export class EffectDefinitionsModule {}

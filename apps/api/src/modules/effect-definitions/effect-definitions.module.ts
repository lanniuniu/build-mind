import { Module } from '@nestjs/common';
import { EffectDefinitionsController } from './effect-definitions.controller.js';
import { EffectDefinitionsService } from './effect-definitions.service.js';
import { EffectDefinitionLinkService } from './effect-definition-link.service.js';

@Module({
  controllers: [EffectDefinitionsController],
  providers: [EffectDefinitionsService, EffectDefinitionLinkService],
  exports: [EffectDefinitionsService, EffectDefinitionLinkService],
})
export class EffectDefinitionsModule {}

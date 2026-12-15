import { Module } from '@nestjs/common';

import { BuildsController } from './builds.controller.js';
import { BuildsService } from './builds.service.js';
import { BuildValidatorService } from './build-validator.service.js';
import { BuildRevisionService } from './build-revision.service.js';
import { BuildCompareService } from './build-compare.service.js';
import { EngineModule } from '../engine/engine.module.js';
import { BuildCalculationService } from './build-calculation.service.js';

@Module({
  imports: [EngineModule],
  controllers: [BuildsController],
  providers: [
    BuildsService,
    BuildValidatorService,
    BuildRevisionService,
    BuildCompareService,
    BuildCalculationService,
  ],
})
export class BuildsModule {}

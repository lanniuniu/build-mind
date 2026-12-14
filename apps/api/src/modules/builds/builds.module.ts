import { Module } from '@nestjs/common';

import { BuildsController } from './builds.controller.js';
import { BuildsService } from './builds.service.js';
import { BuildValidatorService } from './build-validator.service.js';
import { BuildRevisionService } from './build-revision.service.js';
import { BuildCompareService } from './build-compare.service.js';


@Module({
  controllers: [BuildsController],
  providers: [BuildsService, BuildValidatorService, BuildRevisionService, BuildCompareService],
})
export class BuildsModule {}

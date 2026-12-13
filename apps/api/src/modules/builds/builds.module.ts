import { Module } from '@nestjs/common';

import { BuildsController } from './builds.controller.js';
import { BuildsService } from './builds.service.js';
import { BuildValidatorService } from './build-validator.service.js';

@Module({
  controllers: [BuildsController],
  providers: [BuildsService, BuildValidatorService],
})
export class BuildsModule {}

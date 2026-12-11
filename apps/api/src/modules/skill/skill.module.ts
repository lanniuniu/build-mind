import { Module } from '@nestjs/common';

import { SkillsController } from './skill.controller.js';
import { SkillsService } from './skill.service.js';

@Module({
  controllers: [SkillsController],
  providers: [SkillsService],
  exports: [SkillsService],
})
export class SkillsModule {}
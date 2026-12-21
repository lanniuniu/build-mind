import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module.js';
import { EquipmentModule } from './modules/equipment/equipment.module.js';
import { GameModule } from './modules/game/game.module.js';
import { GameVersionModule } from './modules/game-version/game-version.module.js';
import { SkillsModule } from './modules/skill/skill.module.js';
import { BuildsModule } from './modules/builds/builds.module.js';
import { EffectDefinitionsModule } from './modules/effect-definitions/effect-definitions.module.js';
import { EquipmentSetsModule } from './modules/equipment-sets/equipment-sets.module.js';
import { GameDataImportModule } from './modules/game-data-import/game-data-import.module.js';
import { AgentModule } from './modules/agent/agent.module.js';
import { AiModule } from './modules/agent/ai/ai.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    EquipmentModule,
    GameModule,
    GameVersionModule,
    SkillsModule,
    BuildsModule,
    EffectDefinitionsModule,
    EquipmentSetsModule,
    GameDataImportModule,
    AgentModule,
    AiModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

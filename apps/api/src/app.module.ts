import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module.js";
import { EquipmentModule } from "./modules/equipment/equipment.module.js";
import { GameModule } from './modules/game/game.module.js';
import { GameVersionModule } from './modules/game-version/game-version.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    EquipmentModule,
    GameModule,
    GameVersionModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

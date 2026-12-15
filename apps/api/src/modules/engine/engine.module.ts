import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { EngineClientService } from './engine-client.service.js';

@Module({
  imports: [ConfigModule],
  providers: [EngineClientService],
  exports: [EngineClientService],
})
export class EngineModule {}

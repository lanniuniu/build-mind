import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { EffectDefinitionsService } from './effect-definitions.service.js';
import { CreateEffectDefinitionDto } from './dto/create-effect-definition.dto.js';
import { UpdateEffectDefinitionDto } from './dto/update-effect-definition.dto.js';
import { QueryEffectDefinitionDto } from './dto/query-effect-definition.dto.js';

@Controller()
export class EffectDefinitionsController {
  constructor(
    private readonly effectDefinitionsService: EffectDefinitionsService,
  ) {}

  @Post('games/:gameId/versions/:versionId/effect-definitions')
  create(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Body() dto: CreateEffectDefinitionDto,
  ) {
    return this.effectDefinitionsService.create(gameId, versionId, dto);
  }

  @Get('games/:gameId/versions/:versionId/effect-definitions')
  findAll(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Query() query: QueryEffectDefinitionDto,
  ) {
    return this.effectDefinitionsService.findAll(gameId, versionId, query);
  }

  @Get('games/:gameId/versions/:versionId/effect-definitions/:id')
  findOne(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Param('id') id: string,
  ) {
    return this.effectDefinitionsService.findOne(gameId, versionId, id);
  }

  @Patch('games/:gameId/versions/:versionId/effect-definitions/:id')
  update(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Param('id') id: string,
    @Body() dto: UpdateEffectDefinitionDto,
  ) {
    return this.effectDefinitionsService.update(gameId, versionId, id, dto);
  }

  @Delete('games/:gameId/versions/:versionId/effect-definitions/:id')
  remove(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Param('id') id: string,
  ) {
    return this.effectDefinitionsService.remove(gameId, versionId, id);
  }
}

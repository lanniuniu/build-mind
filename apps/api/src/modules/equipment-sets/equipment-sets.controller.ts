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

import { EquipmentSetsService } from './equipment-sets.service.js';
import { CreateEquipmentSetDto } from './dto/create-equipment-set.dto.js';
import { UpdateEquipmentSetDto } from './dto/update-equipment-set.dto.js';

@Controller()
export class EquipmentSetsController {
  constructor(private readonly equipmentSetsService: EquipmentSetsService) {}

  @Post('games/:gameId/versions/:versionId/equipment-sets')
  create(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Body() dto: CreateEquipmentSetDto,
  ) {
    return this.equipmentSetsService.create(gameId, versionId, dto);
  }

  @Get('games/:gameId/versions/:versionId/equipment-sets')
  findAll(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Query('keyword') keyword?: string,
  ) {
    return this.equipmentSetsService.findAll(gameId, versionId, keyword);
  }

  @Get('games/:gameId/versions/:versionId/equipment-sets/:id')
  findOne(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Param('id') id: string,
  ) {
    return this.equipmentSetsService.findOne(gameId, versionId, id);
  }

  @Patch('games/:gameId/versions/:versionId/equipment-sets/:id')
  update(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Param('id') id: string,
    @Body() dto: UpdateEquipmentSetDto,
  ) {
    return this.equipmentSetsService.update(gameId, versionId, id, dto);
  }

  @Delete('games/:gameId/versions/:versionId/equipment-sets/:id')
  remove(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Param('id') id: string,
  ) {
    return this.equipmentSetsService.remove(gameId, versionId, id);
  }
}

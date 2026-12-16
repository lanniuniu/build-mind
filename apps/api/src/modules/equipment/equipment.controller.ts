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

import { EquipmentService } from './equipment.service.js';
import { QueryEquipmentDto } from './dto/query-equipment.dto.js';
import { CreateEquipmentDto } from './dto/create-equipment.dto.js';
import { UpdateEquipmentDto } from './dto/update-equipment.dto.js';

@Controller('games/:gameId/versions/:versionId/equipment')
export class EquipmentController {
  constructor(private readonly equipmentService: EquipmentService) {}

  /**
   * GET /games/:gameId/versions/:versionId/equipment
   * 获取装备列表
   */
  @Get()
  findAll(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Query() query: QueryEquipmentDto,
  ) {
    return this.equipmentService.findAll(gameId, versionId, query);
  }

  /**
   * GET /games/:gameId/versions/:versionId/equipment/:id
   * 获取装备详情
   */
  @Get(':id')
  findOne(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Param('id') id: string,
  ) {
    return this.equipmentService.findOne(gameId, versionId, id);
  }

  @Post()
  create(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Body() dto: CreateEquipmentDto,
  ) {
    return this.equipmentService.create(gameId, versionId, dto);
  }

  @Patch(':id')
  update(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Param('id') id: string,
    @Body() dto: UpdateEquipmentDto,
  ) {
    return this.equipmentService.update(gameId, versionId, id, dto);
  }

  @Delete(':id')
  remove(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Param('id') id: string,
  ) {
    return this.equipmentService.remove(gameId, versionId, id);
  }
}

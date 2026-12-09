import { Controller, Get, Param, Query } from '@nestjs/common';

import { EquipmentService } from './equipment.service.js';
import { QueryEquipmentDto } from './dto/query-equipment.dto.js';

@Controller('equipment')
export class EquipmentController {
  constructor(private readonly equipmentService: EquipmentService) {}

  /**
   * GET /api/equipment
   * 获取装备列表
   */
  @Get()
  findAll(@Query() query: QueryEquipmentDto) {
    return this.equipmentService.findAll(query);
  }

  /**
   * GET /api/equipment/:id
   * 获取装备详情
   */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.equipmentService.findOne(id);
  }
}

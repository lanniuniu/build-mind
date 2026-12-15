import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Put,
} from '@nestjs/common';

import { BuildsService } from './builds.service.js';

import { CreateBuildDto } from './dto/create-build.dto.js';
import { UpdateBuildDto } from './dto/update-build.dto.js';
import { QueryBuildDto } from './dto/query-build.dto.js';
import { SetBuildEquipmentsDto } from './dto/set-build-equipments.dto.js';
import { UpsertBuildEquipmentDto } from './dto/upsert-build-equipment.dto.js';
import { SetBuildSkillsDto } from './dto/set-build-skills.dto.js';
import { UpsertBuildSkillDto } from './dto/upsert-build-skill.dto.js';
import { BuildValidatorService } from './build-validator.service.js';
import { CopyBuildDto } from './dto/copy-build.dto.js';
import { BuildRevisionService } from './build-revision.service.js';
import { RestoreBuildRevisionDto } from './dto/restore-build-revision.dto.js';
import { BuildCompareService } from './build-compare.service.js';
import { BuildCalculationService } from './build-calculation.service.js';

@Controller('builds')
export class BuildsController {
  constructor(
    private readonly buildsService: BuildsService,
    private readonly buildValidatorService: BuildValidatorService,
    private readonly buildRevisionService: BuildRevisionService,
    private readonly buildCompareService: BuildCompareService,
    private readonly buildCalculationService: BuildCalculationService,
  ) {}

  @Post()
  create(@Body() dto: CreateBuildDto) {
    return this.buildsService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryBuildDto) {
    return this.buildsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.buildsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateBuildDto) {
    return this.buildsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.buildsService.remove(id);
  }

  // ========== 装备配置 ==========

  // 批量替换装备
  @Put(':id/equipments')
  setEquipments(@Param('id') id: string, @Body() dto: SetBuildEquipmentsDto) {
    return this.buildsService.setEquipments(id, dto);
  }

  // 添加或替换单件装备
  @Post(':id/equipments')
  upsertEquipment(
    @Param('id') id: string,
    @Body() dto: UpsertBuildEquipmentDto,
  ) {
    return this.buildsService.upsertEquipment(id, dto);
  }

  // 移除装备
  @Delete(':id/equipments/:equipmentId')
  removeEquipment(
    @Param('id') id: string,
    @Param('equipmentId') equipmentId: string,
  ) {
    return this.buildsService.removeEquipment(id, equipmentId);
  }

  // ========== 技能配置 ==========

  // 批量替换技能
  @Put(':id/skills')
  setSkills(@Param('id') id: string, @Body() dto: SetBuildSkillsDto) {
    return this.buildsService.setSkills(id, dto);
  }

  // 添加或更新单个技能
  @Post(':id/skills')
  upsertSkill(@Param('id') id: string, @Body() dto: UpsertBuildSkillDto) {
    return this.buildsService.upsertSkill(id, dto);
  }

  // 移除技能
  @Delete(':id/skills/:skillId')
  removeSkill(@Param('id') id: string, @Param('skillId') skillId: string) {
    return this.buildsService.removeSkill(id, skillId);
  }

  @Post(':id/validate')
  validate(@Param('id') id: string) {
    return this.buildValidatorService.validate(id);
  }

  @Post(':id/copy')
  copy(@Param('id') id: string, @Body() dto: CopyBuildDto) {
    return this.buildsService.copy(id, dto);
  }

  @Get(':id/revisions')
  findRevisions(@Param('id') id: string) {
    return this.buildRevisionService.findAll(id);
  }

  @Get(':id/revisions/:revisionId')
  findRevision(
    @Param('id') id: string,
    @Param('revisionId') revisionId: string,
  ) {
    return this.buildRevisionService.findOne(id, revisionId);
  }

  @Get(':id/revisions/:fromRevisionId/diff/:toRevisionId')
  compareRevisions(
    @Param('id') id: string,
    @Param('fromRevisionId') fromRevisionId: string,
    @Param('toRevisionId') toRevisionId: string,
  ) {
    return this.buildRevisionService.compare(id, fromRevisionId, toRevisionId);
  }

  @Post(':id/revisions/:revisionId/restore')
  restoreRevision(
    @Param('id') id: string,
    @Param('revisionId') revisionId: string,
    @Body() dto: RestoreBuildRevisionDto,
  ) {
    return this.buildRevisionService.restore(id, revisionId, dto);
  }

  @Get(':buildId/compare/:targetBuildId')
  compare(
    @Param('buildId') buildId: string,
    @Param('targetBuildId') targetBuildId: string,
  ) {
    return this.buildCompareService.compare(buildId, targetBuildId);
  }

  @Post(':id/calculate')
  calculate(@Param('id') id: string) {
    return this.buildCalculationService.calculate(id);
  }
}

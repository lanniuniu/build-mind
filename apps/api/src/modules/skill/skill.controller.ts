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
  
  import { SkillsService } from './skill.service.js';
  import { CreateSkillDto } from './dto/create-skill.dto.js';
  import { UpdateSkillDto } from './dto/update-skill.dto.js';
  import { QuerySkillDto } from './dto/query-skill.dto.js';
  
  @Controller()
  export class SkillsController {
    constructor(private readonly skillsService: SkillsService) {}
  
    @Get('games/:gameId/versions/:versionId/skills')
    findAll(
      @Param('gameId') gameId: string,
      @Param('versionId') versionId: string,
      @Query() query: QuerySkillDto,
    ) {
      return this.skillsService.findAll(gameId, versionId, query);
    }
  
    @Get('games/:gameId/versions/:versionId/skills/:id')
    findOne(
      @Param('gameId') gameId: string,
      @Param('versionId') versionId: string,
      @Param('id') id: string,
    ) {
      return this.skillsService.findOne(gameId, versionId, id);
    }
  
    @Post('games/:gameId/versions/:versionId/skills')
    create(
      @Param('gameId') gameId: string,
      @Param('versionId') versionId: string,
      @Body() dto: CreateSkillDto,
    ) {
      return this.skillsService.create(gameId, versionId, dto);
    }
  
    @Patch('games/:gameId/versions/:versionId/skills/:id')
    update(
      @Param('gameId') gameId: string,
      @Param('versionId') versionId: string,
      @Param('id') id: string,
      @Body() dto: UpdateSkillDto,
    ) {
      return this.skillsService.update(gameId, versionId, id, dto);
    }
  
    @Delete('games/:gameId/versions/:versionId/skills/:id')
    remove(
      @Param('gameId') gameId: string,
      @Param('versionId') versionId: string,
      @Param('id') id: string,
    ) {
      return this.skillsService.remove(gameId, versionId, id);
    }
  }
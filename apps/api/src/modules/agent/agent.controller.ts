import { Body, Controller, Param, Post } from '@nestjs/common';

import { AgentService } from './agent.service.js';
import { AgentChatInput } from './dto/agent-chat.input.js';
import { BuildPlanningService } from './build-planning.service.js';
import { SaveBuildCandidateDto } from './dto/save-build-candidate.dto.js';

@Controller('games/:gameId/versions/:versionId/agent')
export class AgentController {
  constructor(
    private readonly agentService: AgentService,
    private readonly buildPlanningService: BuildPlanningService,
  ) {}

  @Post('chat')
  chat(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Body() dto: AgentChatInput,
  ) {
    return this.agentService.chat(
      {
        gameId,
        versionId,
      },
      dto.message,
    );
  }

  @Post('plan')
  plan(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Body() dto: AgentChatInput,
  ) {
    return this.buildPlanningService.plan(
      {
        gameId,
        versionId,
      },
      dto.message,
    );
  }

  @Post('save')
  save(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Body() dto: SaveBuildCandidateDto,
  ) {
    return this.buildPlanningService.saveCandidate({ gameId, versionId }, dto);
  }
}

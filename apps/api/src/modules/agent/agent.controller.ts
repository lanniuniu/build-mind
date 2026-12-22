import { Body, Controller, Param, Post } from '@nestjs/common';

import { AgentService } from './agent.service.js';
import { AgentChatInput } from './dto/agent-chat.input.js';

@Controller('games/:gameId/versions/:versionId/agent')
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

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
}

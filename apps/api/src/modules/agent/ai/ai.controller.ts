import { Body, Controller, Post } from '@nestjs/common';

import { AiService } from './ai.service.js';
import { GenerateTextDto } from '../dto/generate-text.dto.js';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('generate')
  generateText(@Body() dto: GenerateTextDto) {
    return this.aiService.generateText(dto.prompt);
  }
}

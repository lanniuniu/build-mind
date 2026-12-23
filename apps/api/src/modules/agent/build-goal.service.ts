import { Injectable } from '@nestjs/common';

import { BuildGoalParserService } from './parsers/build-goal-parser.service.js';
import { BuildGoalValidatorService } from './validators/build-goal-validator.service.js';

@Injectable()
export class BuildGoalService {
  constructor(
    private readonly parser: BuildGoalParserService,
    private readonly validator: BuildGoalValidatorService,
  ) {}

  async analyze(gameId: string, gameVersionId: string, message: string) {
    // 1. 自然语言解析
    const goal = await this.parser.parse(message);

    // 2. 根据当前游戏版本验证效果代码
    const validation = await this.validator.validate(
      gameId,
      gameVersionId,
      goal,
    );

    return validation;
  }
}

import 'reflect-metadata';
import 'dotenv/config';

import { ConfigService } from '@nestjs/config';

import { AiService } from '../src/modules/ai/ai.service.js';
import { BuildGoalParserService } from '../src/modules/agent/parsers/build-goal-parser.service.js';

async function bootstrap() {
  // 直接实例化依赖，避免测试脚本中的 Nest DI 元数据问题
  const configService = new ConfigService();

  const aiService = new AiService(configService);

  const parser = new BuildGoalParserService(aiService);

  const result = await parser.parse(
    '我想做一套太刀武士流派的进攻型构筑。' +
      '优先提高强攻击伤害，其次提高近距离伤害。' +
      '最好能利用套装效果。',
  );

  console.log('BuildGoal 解析结果：', JSON.stringify(result, null, 2));
}

bootstrap().catch((error) => {
  console.error('BuildGoal 真实模型调用失败：', error);
  process.exitCode = 1;
});

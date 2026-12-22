import {
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateText } from 'ai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly configService: ConfigService) {}

  getChatModel(): ReturnType<
    ReturnType<typeof createOpenAICompatible>['chatModel']
  > {
    const apiKey = this.configService.get<string>('SILICONFLOW_API_KEY');

    if (!apiKey) {
      throw new ServiceUnavailableException(
        'AI 服务未配置，请检查 SILICONFLOW_API_KEY',
      );
    }

    const baseURL =
      this.configService.get<string>('SILICONFLOW_BASE_URL') ??
      'https://api.siliconflow.cn/v1';

    const modelId =
      this.configService.get<string>('SILICONFLOW_MODEL') ??
      'THUDM/GLM-Z1-9B-0414';

    const provider = createOpenAICompatible({
      name: 'siliconflow',
      apiKey,
      baseURL,
    });

    return provider.chatModel(modelId);
  }

  async generateText(prompt: string): Promise<{ text: string }> {
    try {
      const result = await generateText({
        model: this.getChatModel(),
        prompt,
      });

      return { text: result.text };
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }

      this.logger.error(
        'SiliconFlow 模型调用失败',
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException('AI 模型调用失败，请稍后重试');
    }
  }
}

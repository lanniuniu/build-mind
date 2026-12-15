import {
  Injectable,
  BadGatewayException,
  GatewayTimeoutException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

export interface EngineModifier {
  stat: string;
  operation: 'flat' | 'percent_add' | 'percent_multiplier';
  value: number;
  source: string;
}

export interface EngineCalculateRequest {
  buildId: string;
  gameVersionId: string;
  baseStats: Record<string, number>;
  modifiers: EngineModifier[];
}

export interface EngineCalculateResponse {
  buildId: string;
  gameVersionId: string;
  stats: Record<
    string,
    {
      base: number;
      flat: number;
      percentAdd: number;
      percentMultiplier: number;
      final: number;
      sources: string[];
    }
  >;
}

@Injectable()
export class EngineClientService {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(private readonly config: ConfigService) {
    this.baseUrl = (
      this.config.get<string>('ENGINE_BASE_URL') ?? 'http://localhost:4100'
    ).replace(/\/+$/, '');

    this.timeoutMs = Number(
      this.config.get<string>('ENGINE_TIMEOUT_MS') ?? 5000,
    );
  }

  async calculate(
    request: EngineCalculateRequest,
  ): Promise<EngineCalculateResponse> {
    let response: Response;

    try {
      response = await fetch(`${this.baseUrl}/internal/v1/calculate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError') {
        throw new GatewayTimeoutException('Build 计算引擎响应超时');
      }

      throw new ServiceUnavailableException('Build 计算引擎暂时不可用');
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `Build 计算引擎返回错误状态：${response.status}`,
      );
    }

    try {
      return (await response.json()) as EngineCalculateResponse;
    } catch {
      throw new BadGatewayException('Build 计算引擎返回了无效响应');
    }
  }
}

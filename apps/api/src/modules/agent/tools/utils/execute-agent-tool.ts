import {
  BadRequestException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';

import type { AgentToolResult } from '../types/agent-tool-result.js';

export async function executeAgentTool<T>(
  callback: () => Promise<T>,
): Promise<AgentToolResult<T>> {
  try {
    const data = await callback();

    return {
      success: true,
      data,
    };
  } catch (error) {
    if (error instanceof BadRequestException) {
      return {
        success: false,
        data: null,
        error: {
          code: 'INVALID_ARGUMENT',
          message: '工具参数不合法，请检查输入。',
        },
      };
    }

    if (error instanceof NotFoundException) {
      return {
        success: false,
        data: null,
        error: {
          code: 'RESOURCE_NOT_FOUND',
          message: '请求的数据不存在。',
        },
      };
    }

    if (error instanceof HttpException) {
      return {
        success: false,
        data: null,
        error: {
          code: 'BUSINESS_ERROR',
          message: '工具执行失败，请检查请求条件。',
        },
      };
    }

    throw error;
  }
}

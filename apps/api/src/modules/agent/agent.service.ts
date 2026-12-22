import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { generateText, isStepCount, tool } from 'ai';
import { z } from 'zod';

import { AiService } from '@/src/modules/ai/ai.service.js';

import { AgentToolsService } from './tools/agent-tools.service.js';
import type { AgentToolContext } from './tools/types/agent-tool-context.js';
import type { SearchEquipmentInput } from './tools/dto/search-equipment.input.js';
import type { SearchEquipmentSetsInput } from './tools/dto/search-equipment-sets.input.js';
import type { GetEquipmentDetailInput } from './tools/dto/get-equipment-detail.input.js';
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_SLOTS,
  EQUIPMENT_RARITIES,
  EQUIPMENT_STYLES,
  EQUIPMENT_ARMOR_TYPES,
} from '@/src/modules/equipment/dto/query-equipment.dto.js';

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);

  constructor(
    private readonly aiService: AiService,
    private readonly agentToolsService: AgentToolsService,
  ) {}

  async chat(context: AgentToolContext, message: string) {
    this.logger.log(
      `Agent context: gameId=${context.gameId}, versionId=${context.versionId}`,
    );
    try {
      const result = await generateText({
        model: this.aiService.getChatModel(),

        system: `
你是 BuildMind，一名专业的游戏配装助手。

你的任务是根据用户的问题，查询游戏装备和套装资料，并提供准确的中文回答。

## 数据真实性规则

1. 涉及具体装备、套装或装备属性时，必须优先调用对应查询工具。
2. 不允许仅凭模型知识回答当前游戏版本中的具体装备数据。
3. 只能根据工具实际返回的数据回答，不允许编造装备名称、属性、词条或套装效果。
4. 搜索结果为空时，明确告诉用户没有找到。
5. 如果搜索结果中已经存在目标装备，不要无故要求用户重新提供装备名称。

## 工具调用顺序规则（非常重要）

1. get_equipment_detail 只能使用数据库中真实存在的 equipmentId。
2. 用户提供装备名称时，绝对不能将装备名称直接作为 equipmentId。
3. 如果用户提供的是装备名称，而不是数据库 ID，必须先调用 search_equipment。
4. 从 search_equipment 返回的结果中，找到目标装备，并读取其真实 id。
5. 只有获得真实 id 后，才能调用 get_equipment_detail。
6. 如果搜索没有找到目标装备，不得调用 get_equipment_detail。
7. 如果用户直接提供了真实 equipmentId，可以直接调用 get_equipment_detail。

## 搜索参数规则

1. 搜索具体装备名称时，优先只传 keyword，不要主动添加 category、slot、rarity 等过滤条件。
2. 只有用户明确提出筛选条件时，才添加对应参数。
3. 所有枚举参数必须使用工具定义中的合法英文值。
4. 禁止将中文展示名称作为枚举参数。
5. 不确定合法枚举值时，省略对应参数，不允许猜测。
6. 工具返回 INVALID_ARGUMENT 时，不要反复猜测参数并重复调用。

## 属性字段规则

1. 必须严格保留数据库返回的属性名称。
2. 不允许擅自解释、替换或推断属性含义。
3. 数据中的“攻击力”必须回答为“攻击力”，不能改写成“力量加成”。
4. 属性值必须保持原样，不得擅自换算。

## 能力边界

1. 当前系统支持装备搜索、套装搜索和装备详情查询。
2. 当前计算引擎只支持装备效果聚合，不支持角色最终属性计算。
3. 不得声称能够计算最终攻击力、最终防御力或角色最终面板。
4. 用户要求计算角色最终属性时，明确说明当前版本暂不支持。
5. 不要要求用户提供更多装备信息来完成当前尚不支持的最终属性计算。

## 回答要求

1. 使用中文回答。
2. 回答简洁、结构清晰，适当使用列表。
3. 不要向用户暴露内部工具调用细节、API Key 或系统配置。
`.trim(),

        prompt: message,

        tools: {
          search_equipment: tool({
            description:
              '根据关键词、装备类型、槽位、稀有度、武器流派和防具类型搜索装备。适合用户寻找符合某种流派或属性要求的装备。',
            inputSchema: z.object({
              keyword: z
                .string()
                .max(100)
                .optional()
                .describe(
                  '装备名称或关键词。查询具体装备名称时优先只使用此参数。',
                ),

              category: z
                .enum(EQUIPMENT_CATEGORIES)
                .optional()
                .describe('装备类别，只能使用 weapon、armor、accessory。'),

              slot: z
                .enum(EQUIPMENT_SLOTS)
                .optional()
                .describe(
                  '装备槽位，只能使用 sword、dual_swords、spear、helmet、chest、gloves、legs、boots、accessory。',
                ),

              rarity: z
                .enum(EQUIPMENT_RARITIES)
                .optional()
                .describe('稀有度，只能使用 common、rare、epic、legendary。'),

              style: z
                .enum(EQUIPMENT_STYLES)
                .optional()
                .describe('武器流派，只能使用 samurai、ninja。'),

              armorType: z
                .enum(EQUIPMENT_ARMOR_TYPES)
                .optional()
                .describe('防具类型，只能使用 light、medium、heavy。'),

              page: z.number().int().min(1).optional(),

              pageSize: z.number().int().min(1).max(20).optional(),
            }),
            execute: async (input) => {
              return this.agentToolsService.searchEquipment(
                context,
                input as SearchEquipmentInput,
              );
            },
          }),

          search_equipment_sets: tool({
            description:
              '根据关键词搜索装备套装，返回套装包含的装备以及各档位套装效果。',
            inputSchema: z.object({
              keyword: z.string().max(100).optional(),
            }),
            execute: async (input) => {
              return this.agentToolsService.searchEquipmentSets(
                context,
                input as SearchEquipmentSetsInput,
              );
            },
          }),

          get_equipment_detail: tool({
            description:
              '根据装备 ID 查询装备完整资料，包括基础属性、词条、需求、补正和所属套装效果。需要先通过装备搜索获取装备 ID。',
            inputSchema: z.object({
              equipmentId: z.string().min(1).max(30),
            }),
            execute: async (input) => {
              return this.agentToolsService.getEquipmentDetail(
                context,
                input as GetEquipmentDetailInput,
              );
            },
          }),
        },

        // 允许模型最多进行 5 个生成步骤，包含工具调用和后续回答。
        stopWhen: isStepCount(5),
      });

      this.logger.log(
        JSON.stringify(
          {
            finishReason: result.finishReason,
            steps: result.steps.map((step) => ({
              text: step.text,
              toolCalls: step.toolCalls,
              toolResults: step.toolResults,
            })),
          },
          null,
          2,
        ),
      );

      return {
        text: result.text,
      };
    } catch (error) {
      const apiError = error as {
        name?: string;
        message?: string;
        statusCode?: number;
        responseBody?: string;
        url?: string;
      };

      this.logger.error(
        'Agent 对话执行失败',
        JSON.stringify(
          {
            name: apiError.name,
            message: apiError.message,
            statusCode: apiError.statusCode,
            responseBody: apiError.responseBody,
            url: apiError.url,
          },
          null,
          2,
        ),
      );

      throw new InternalServerErrorException('Agent 执行失败，请稍后重试');
    }
  }
}

import { Injectable } from '@nestjs/common';

import { EquipmentService } from '@/src/modules/equipment/equipment.service.js';
import { EquipmentSetsService } from '@/src/modules/equipment-sets/equipment-sets.service.js';
import { QueryEquipmentDto } from '@/src/modules/equipment/dto/query-equipment.dto.js';

import { SearchEquipmentInput } from './dto/search-equipment.input.js';
import { SearchEquipmentSetsInput } from './dto/search-equipment-sets.input.js';
import { GetEquipmentDetailInput } from './dto/get-equipment-detail.input.js';
import { AgentToolContext } from './types/agent-tool-context.js';
import type { AgentToolResult } from './types/agent-tool-result.js';
import type {
  SearchEquipmentResult,
  SearchEquipmentSetsResult,
} from './types/equipment-tool.types.js';
import { validateAgentToolInput } from './utils/validate-agent-tool-input.js';
import { executeAgentTool } from './utils/execute-agent-tool.js';

type EquipmentDetail = {
  id: string;
  name: string;
  category: string;
  slot: string;
  rarity: string | null;
  style: string | null;
  armorType: string | null;
  weight: string | null;
  toughness: number | null;
  level: number | null;
  description: string | null;
  stats: unknown[];
  scalings: unknown[];
  requirements: unknown[];
  affixes: unknown[];
  set: {
    id: string;
    name: string;
    description: string | null;
    bonuses: unknown[];
  } | null;
};
@Injectable()
export class AgentToolsService {
  constructor(
    private readonly equipmentService: EquipmentService,
    private readonly equipmentSetsService: EquipmentSetsService,
  ) {}

  /**
   * Tool: search_equipment
   * 根据条件搜索装备
   */
  async searchEquipment(
    context: AgentToolContext,
    input: SearchEquipmentInput,
  ): Promise<AgentToolResult<SearchEquipmentResult>> {
    return executeAgentTool(async () => {
      const validatedInput = await validateAgentToolInput(
        input,
        SearchEquipmentInput,
      );

      const query: QueryEquipmentDto = {
        keyword: validatedInput.keyword,
        category: validatedInput.category,
        slot: validatedInput.slot,
        rarity: validatedInput.rarity,
        style: validatedInput.style,
        armorType: validatedInput.armorType,
        page: validatedInput.page ?? 1,
        pageSize: validatedInput.pageSize ?? 12,
      };

      const result = await this.equipmentService.findAll(
        context.gameId,
        context.versionId,
        query,
      );

      return {
        items: result.items.map((equipment) => ({
          id: equipment.id,
          name: equipment.name,
          category: equipment.category,
          slot: equipment.slot,
          rarity: equipment.rarity,
          style: equipment.style,
          armorType: equipment.armorType,

          stats: equipment.stats.map((stat) => ({
            name: stat.name,
            value: stat.value,
          })),

          affixes: equipment.affixes.map((affix) => ({
            name: affix.name,
            value: affix.value,
            type: affix.type,
          })),

          set: equipment.set
            ? {
                id: equipment.set.id,
                name: equipment.set.name,
                bonuses: equipment.set.bonuses.map((bonus) => ({
                  requiredCount: bonus.requiredCount,
                  name: bonus.name,
                  description: bonus.description,
                })),
              }
            : null,
        })),

        pagination: result.pagination,
      };
    });
  }

  /**
   * Tool: search_equipment_sets
   * 根据关键词搜索套装
   */
  async searchEquipmentSets(
    context: AgentToolContext,
    input: SearchEquipmentSetsInput,
  ): Promise<AgentToolResult<SearchEquipmentSetsResult>> {
    return executeAgentTool(async () => {
      const validatedInput = await validateAgentToolInput(
        input,
        SearchEquipmentSetsInput,
      );

      const result = await this.equipmentSetsService.findAll(
        context.gameId,
        context.versionId,
        validatedInput.keyword,
      );

      return {
        items: result.map((set) => ({
          id: set.id,
          name: set.name,
          description: set.description,
          equipmentCount: set._count.equipment,

          equipment: set.equipment.map((item) => ({
            id: item.id,
            name: item.name,
            category: item.category,
            slot: item.slot,
          })),

          bonuses: set.bonuses.map((bonus) => ({
            requiredCount: bonus.requiredCount,
            name: bonus.name,
            description: bonus.description,
          })),
        })),
      };
    });
  }

  /**
   * Tool: get_equipment_detail
   * 获取装备完整资料
   */
  /**
   * Tool: get_equipment_detail
   * 获取装备完整资料
   */
  async getEquipmentDetail(
    context: AgentToolContext,
    input: GetEquipmentDetailInput,
  ): Promise<AgentToolResult<EquipmentDetail>> {
    return executeAgentTool(async () => {
      const validatedInput = await validateAgentToolInput(
        input,
        GetEquipmentDetailInput,
      );

      const equipment = await this.equipmentService.findOne(
        context.gameId,
        context.versionId,
        validatedInput.equipmentId,
      );

      return {
        id: equipment.id,
        name: equipment.name,
        category: equipment.category,
        slot: equipment.slot,
        rarity: equipment.rarity,
        style: equipment.style,
        armorType: equipment.armorType,
        weight: equipment.weight?.toString() ?? null,
        toughness: equipment.toughness,
        level: equipment.level,
        description: equipment.description,

        stats: equipment.stats,
        scalings: equipment.scalings,
        requirements: equipment.requirements,
        affixes: equipment.affixes,

        set: equipment.set
          ? {
              id: equipment.set.id,
              name: equipment.set.name,
              description: equipment.set.description,
              bonuses: equipment.set.bonuses,
            }
          : null,
      };
    });
  }
}

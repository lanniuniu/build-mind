import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '@/src/prisma/prisma.service.js';

import { ImportEquipmentDto } from './dto/import-equipment.dto.js';
import { ImportEquipmentPreviewDto } from './dto/import-equipment-preview.dto.js';

import { ImportEquipmentSetDto } from './dto/import-equipment-set.dto.js';
import { ImportEquipmentItemDto } from './dto/import-equipment-item.dto.js';

type ImportError = {
  index: number;
  name: string;
  reason: string;
};

type ImportSummary = {
  total: number;
  created: number;
  skipped: number;
  failed: number;
  errors: ImportError[];
};

@Injectable()
export class GameDataImportService {
  constructor(private readonly prisma: PrismaService) {}

  async previewEquipmentImport(
    gameId: string,
    versionId: string,
    dto: ImportEquipmentDto,
  ): Promise<ImportEquipmentPreviewDto> {
    return this.runEquipmentImport(gameId, versionId, dto, false);
  }

  async importEquipment(
    gameId: string,
    versionId: string,
    dto: ImportEquipmentDto,
  ): Promise<ImportEquipmentPreviewDto> {
    return this.runEquipmentImport(gameId, versionId, dto, true);
  }

  private async runEquipmentImport(
    gameId: string,
    versionId: string,
    dto: ImportEquipmentDto,
    persist: boolean,
  ): Promise<ImportEquipmentPreviewDto> {
    const sets = dto.sets ?? [];
    const equipments = dto.equipments ?? [];

    if (sets.length === 0 && equipments.length === 0) {
      throw new BadRequestException('至少需要提供一条套装或装备数据');
    }

    const gameVersion = await this.prisma.gameVersion.findFirst({
      where: {
        id: versionId,
        gameId,
      },
      select: {
        id: true,
      },
    });

    if (!gameVersion) {
      throw new NotFoundException('游戏版本不存在');
    }

    const summary: ImportSummary = {
      total: sets.length + equipments.length,
      created: 0,
      skipped: 0,
      failed: 0,
      errors: [],
    };

    // 当前版本已有套装
    const existingSets = await this.prisma.equipmentSet.findMany({
      where: { gameVersionId: versionId },
      select: {
        id: true,
        name: true,
      },
    });

    const setIdMap = new Map<string, string>(
      existingSets.map((item) => [item.name, item.id]),
    );

    // 当前版本已有装备
    const existingEquipments = await this.prisma.equipment.findMany({
      where: { gameVersionId: versionId },
      select: {
        name: true,
        category: true,
        slot: true,
      },
    });

    const equipmentKeys = new Set(
      existingEquipments.map((item) => this.getEquipmentKey(item)),
    );

    // 当前版本效果定义
    const effectDefinitions = await this.prisma.effectDefinition.findMany({
      where: { gameVersionId: versionId },
      select: {
        id: true,
        code: true,
      },
    });

    const effectIdMap = new Map(
      effectDefinitions.map((item) => [item.code, item.id]),
    );

    // 记录本批次中已出现的套装名称
    const batchSetNames = new Set<string>();

    // 1. 先处理套装
    for (let index = 0; index < sets.length; index++) {
      const item = sets[index];

      if (setIdMap.has(item.name) || batchSetNames.has(item.name)) {
        summary.skipped++;
        batchSetNames.add(item.name);
        continue;
      }

      const error = this.validateSet(item, effectIdMap);

      if (error) {
        this.addError(summary, index, item.name, error);
        batchSetNames.add(item.name);
        continue;
      }

      try {
        if (persist) {
          const created = await this.prisma.equipmentSet.create({
            data: {
              gameVersionId: versionId,
              name: item.name,
              description: item.description ?? null,
              bonuses: {
                create: (item.bonuses ?? []).map((bonus) => ({
                  requiredCount: bonus.requiredCount,
                  name: bonus.name,
                  description: bonus.description,
                  effectDefinitionId: bonus.effectDefinitionCode
                    ? (effectIdMap.get(bonus.effectDefinitionCode) ?? null)
                    : null,
                })),
              },
            },
            select: {
              id: true,
            },
          });

          setIdMap.set(item.name, created.id);
        } else {
          // Preview 使用占位值，仅用于识别本批次新增套装
          setIdMap.set(item.name, `preview:${item.name}`);
        }

        summary.created++;
        batchSetNames.add(item.name);
      } catch (error) {
        this.addError(summary, index, item.name, this.getErrorMessage(error));
        batchSetNames.add(item.name);
      }
    }

    // 2. 再处理装备
    for (let index = 0; index < equipments.length; index++) {
      const item = equipments[index];

      const key = this.getEquipmentKey(item);

      if (equipmentKeys.has(key)) {
        summary.skipped++;
        continue;
      }

      const error = this.validateEquipment(item, setIdMap, effectIdMap);

      if (error) {
        this.addError(summary, index, item.name, error);
        equipmentKeys.add(key);
        continue;
      }

      try {
        const setId = item.setName
          ? (setIdMap.get(item.setName) ?? null)
          : null;

        if (persist) {
          await this.prisma.equipment.create({
            data: {
              gameVersionId: versionId,
              name: item.name,
              category: item.category,
              slot: item.slot,

              rarity: item.rarity ?? null,
              style: item.style ?? null,
              armorType: item.armorType ?? null,
              weight: item.weight ?? null,
              toughness: item.toughness ?? null,

              level: item.level ?? 1,
              description: item.description ?? null,
              icon: item.icon ?? null,
              breakValue: item.breakValue ?? null,
              blockValue: item.blockValue ?? null,

              source: item.source ?? dto.source ?? null,
              verified: item.verified ?? false,
              setId: setId?.startsWith('preview:') ? null : setId,

              stats: {
                create: (item.stats ?? []).map((stat) => ({
                  name: stat.name,
                  value: stat.value,
                  sortOrder: stat.sortOrder ?? 0,
                })),
              },

              scalings: {
                create: (item.scalings ?? []).map((scaling) => ({
                  attribute: scaling.attribute,
                  grade: scaling.grade ?? null,
                  sortOrder: scaling.sortOrder ?? 0,
                })),
              },

              affixes: {
                create: (item.affixes ?? []).map((affix) => ({
                  name: affix.name,
                  description: affix.description ?? null,
                  value: affix.value ?? null,
                  type: affix.type ?? 'innate',
                  effectDefinitionId: affix.effectDefinitionCode
                    ? (effectIdMap.get(affix.effectDefinitionCode) ?? null)
                    : null,
                  sortOrder: affix.sortOrder ?? 0,
                })),
              },

              requirements: {
                create: (item.requirements ?? []).map((requirement) => ({
                  requirementType: requirement.requirementType ?? 'standard',
                  attribute: requirement.attribute,
                  value: requirement.value,
                })),
              },
            },
          });
        }

        summary.created++;
        equipmentKeys.add(key);
      } catch (error) {
        this.addError(summary, index, item.name, this.getErrorMessage(error));
        equipmentKeys.add(key);
      }
    }

    return summary;
  }

  private validateSet(
    item: ImportEquipmentSetDto,
    effectIdMap: Map<string, string>,
  ): string | null {
    const bonuses = item.bonuses ?? [];
    const requiredCounts = new Set<number>();

    for (const bonus of bonuses) {
      if (requiredCounts.has(bonus.requiredCount)) {
        return `套装效果件数重复：${bonus.requiredCount}`;
      }

      requiredCounts.add(bonus.requiredCount);

      if (
        bonus.effectDefinitionCode &&
        !effectIdMap.has(bonus.effectDefinitionCode)
      ) {
        return `效果定义不存在：${bonus.effectDefinitionCode}`;
      }
    }

    return null;
  }

  private validateEquipment(
    item: ImportEquipmentItemDto,
    setIdMap: Map<string, string>,
    effectIdMap: Map<string, string>,
  ): string | null {
    if (item.setName && !setIdMap.has(item.setName)) {
      return `关联套装不存在或导入失败：${item.setName}`;
    }

    const scalingAttributes = new Set<string>();

    for (const scaling of item.scalings ?? []) {
      if (scalingAttributes.has(scaling.attribute)) {
        return `装备反映属性重复：${scaling.attribute}`;
      }

      scalingAttributes.add(scaling.attribute);
    }

    const requirementKeys = new Set<string>();

    for (const requirement of item.requirements ?? []) {
      const requirementType = requirement.requirementType ?? 'standard';
      const key = `${requirementType}::${requirement.attribute}`;

      if (requirementKeys.has(key)) {
        return `装备属性需求重复：${requirementType} / ${requirement.attribute}`;
      }

      requirementKeys.add(key);
    }

    for (const affix of item.affixes ?? []) {
      if (
        affix.effectDefinitionCode &&
        !effectIdMap.has(affix.effectDefinitionCode)
      ) {
        return `词条效果定义不存在：${affix.effectDefinitionCode}`;
      }
    }

    return null;
  }

  private getEquipmentKey(item: {
    name: string;
    category: string;
    slot: string;
  }): string {
    return `${item.name}::${item.category}::${item.slot}`;
  }

  private addError(
    summary: ImportSummary,
    index: number,
    name: string,
    reason: string,
  ): void {
    summary.failed++;
    summary.errors.push({
      index,
      name,
      reason,
    });
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    return '未知数据库错误';
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '@/src/prisma/prisma.service.js';
import { BuildSnapshot } from './types/build-snapshot.type.js';
import { Prisma } from '@/src/generated/prisma/client.js';

@Injectable()
export class BuildRevisionService {
  constructor(private readonly prisma: PrismaService) {}

  async createRevision(
    tx: Prisma.TransactionClient,
    buildId: string,
    changeType = 'manual',
    changeSummary?: string,
  ) {
    const build = await tx.build.findUnique({
      where: { id: buildId },
      include: {
        equipments: {
          select: {
            equipmentId: true,
            slot: true,
            slotIndex: true,
          },
        },
        skills: {
          select: {
            skillId: true,
            level: true,
          },
        },
      },
    });

    if (!build) {
      throw new NotFoundException('Build 不存在');
    }

    const snapshot: BuildSnapshot = {
      name: build.name,
      description: build.description,
      status: build.status,
      equipments: build.equipments,
      skills: build.skills,
    };

    const latest = await tx.buildRevision.findFirst({
      where: { buildId },
      orderBy: { revision: 'desc' },
      select: { revision: true },
    });

    const revision = (latest?.revision ?? 0) + 1;

    return tx.buildRevision.create({
      data: {
        buildId,
        revision,
        name: build.name,
        description: build.description,
        status: build.status,
        snapshot: snapshot as any,
        changeType,
        changeSummary,
      },
    });
  }

  async findAll(buildId: string) {
    const build = await this.prisma.build.findUnique({
      where: { id: buildId },
      select: { id: true },
    });

    if (!build) {
      throw new NotFoundException('Build 不存在');
    }

    return this.prisma.buildRevision.findMany({
      where: { buildId },
      orderBy: { revision: 'desc' },
    });
  }

  async findOne(buildId: string, revisionId: string) {
    const revision = await this.prisma.buildRevision.findFirst({
      where: {
        id: revisionId,
        buildId,
      },
    });

    if (!revision) {
      throw new NotFoundException('Build 历史版本不存在');
    }

    return revision;
  }
}

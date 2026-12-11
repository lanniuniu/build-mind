import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '@/src/generated/prisma/client.js';
import { PrismaService } from '@/src/prisma/prisma.service.js';
import { CreateGameVersionDto } from './dto/create-game-version.dto.js';

@Injectable()
export class GameVersionService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(gameId: string) {
    const game = await this.prisma.game.findUnique({
      where: { id: gameId },
      select: { id: true },
    });

    if (!game) {
      throw new NotFoundException('游戏不存在');
    }

    return this.prisma.gameVersion.findMany({
      where: { gameId },
      orderBy: [{ isCurrent: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findCurrent(gameId: string) {
    const game = await this.prisma.game.findUnique({
      where: { id: gameId },
      select: { id: true },
    });

    if (!game) {
      throw new NotFoundException('游戏不存在');
    }

    const version = await this.prisma.gameVersion.findFirst({
      where: {
        gameId,
        isCurrent: true,
      },
    });

    if (!version) {
      throw new NotFoundException('该游戏尚未设置当前版本');
    }

    return version;
  }

  async create(gameId: string, dto: CreateGameVersionDto) {
    const game = await this.prisma.game.findUnique({
      where: { id: gameId },
      select: { id: true },
    });

    if (!game) {
      throw new NotFoundException('游戏不存在');
    }

    try {
      return await this.prisma.gameVersion.create({
        data: {
          gameId,
          version: dto.version,
          name: dto.name,
          description: dto.description,
          releasedAt: dto.releasedAt ? new Date(dto.releasedAt) : undefined,
          status: 'draft',
          isCurrent: false,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('该游戏版本号已经存在');
      }

      throw error;
    }
  }

  async setCurrent(gameId: string, versionId: string) {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const version = await tx.gameVersion.findFirst({
            where: {
              id: versionId,
              gameId,
            },
          });

          if (!version) {
            throw new NotFoundException('游戏版本不存在');
          }

          if (version.status === 'archived') {
            throw new ConflictException('已归档的版本不能设置为当前版本');
          }

          await tx.gameVersion.updateMany({
            where: { gameId },
            data: { isCurrent: false },
          });

          return tx.gameVersion.update({
            where: { id: versionId },
            data: {
              isCurrent: true,
              status: 'active',
            },
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException('版本状态发生并发冲突，请重试');
      }

      throw error;
    }
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@/src/generated/prisma/client.js';
import { PrismaService } from '@/src/prisma/prisma.service.js';
import { QueryGameDto } from './dto/query-game.dto.js';

@Injectable()
export class GameService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryGameDto) {
    const where: Prisma.GameWhereInput = {
      ...(query.keyword
        ? {
            name: {
              contains: query.keyword,
            },
          }
        : {}),
    };

    return this.prisma.game.findMany({
      where,
      include: {
        versions: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  async findOne(id: string) {
    const game = await this.prisma.game.findUnique({
      where: { id },
      include: {
        versions: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!game) {
      throw new NotFoundException('游戏不存在');
    }

    return game;
  }
}

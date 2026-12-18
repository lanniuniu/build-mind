import {
  Injectable,
  Inject,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(
    @Inject(ConfigService)
    configService: ConfigService,
  ) {
    const databaseUrl = new URL(
      configService.getOrThrow<string>('DATABASE_URL'),
    );

    const adapter = new PrismaMariaDb({
      host: databaseUrl.hostname,
      port: Number(databaseUrl.port || 3306),
      user: decodeURIComponent(databaseUrl.username),
      password: decodeURIComponent(databaseUrl.password),
      database: databaseUrl.pathname.replace('/', ''),
      connectionLimit: 5,
      allowPublicKeyRetrieval: true, // 安全提醒： allowPublicKeyRetrieval: true 适合开发环境中可信的数据库连接。生产环境建议配置 TLS，不要在不可信的网络连接上随意开启公钥获取。
    });

    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module.js';
import { EffectDefinitionLinkService } from '../src/modules/effect-definitions/effect-definition-link.service.js';

import 'dotenv/config';

import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client.js';

const databaseUrl = new URL(process.env.DATABASE_URL!);

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const url = new URL(databaseUrl);

if (url.protocol !== 'mysql:') {
  throw new Error('DATABASE_URL must use mysql protocol');
}

const databaseName = url.pathname.slice(1);

if (!databaseName) {
  throw new Error('Database name is missing');
}

const adapter = new PrismaMariaDb({
  host: databaseUrl.hostname,
  port: Number(databaseUrl.port || 3306),
  user: decodeURIComponent(databaseUrl.username),
  password: decodeURIComponent(databaseUrl.password),
  database: databaseUrl.pathname.replace('/', ''),
  connectionLimit: 5,
});

const prisma = new PrismaClient({ adapter });

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const service = app.get(EffectDefinitionLinkService);

    const result = await service.link('cmxid13ei0000efmxqlhd70q2', false);

    console.dir(result, { depth: null });

    // const definitions = [
    //   {
    //     code: 'glory_gain',
    //     name: '武功获得量',
    //     category: 'utility',
    //     description: '提高获得的武功数量。',
    //     source: '仁王3游戏数据',
    //     verified: true,
    //   },
    // ];
    // const gameVersionId = 'cmxid13ei0000efmxqlhd70q2';

    // await prisma.effectDefinition.createMany({
    //   data: definitions.map((item) => ({
    //     ...item,
    //     gameVersionId,
    //     source: '仁王3游戏数据',
    //     verified: true,
    //   })),
    //   skipDuplicates: true,
    // });

    // const result = await prisma.effectDefinition.findMany({
    //   where: {
    //     gameVersionId,
    //     code: {
    //       in: [
    //         'glory_gain',
    //       ],
    //     },
    //   },
    //   select: {
    //     code: true,
    //     name: true,
    //     category: true,
    //   },
    // });

    // console.log(result);
  } finally {
    await app.close();
  }
}

bootstrap();

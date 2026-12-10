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

async function main() {
  console.log('Connecting to BuildMind database...');

  await prisma.$connect();

  const result = await prisma.$queryRaw`
      SELECT DATABASE() AS databaseName
    `;

  console.log('Database connected:', result);
  // 仅用于本地演示数据重置。
  // 不要在生产数据库执行这个 seed。
  await prisma.equipmentAffix.deleteMany();
  await prisma.equipmentStat.deleteMany();
  await prisma.equipment.deleteMany();
  await prisma.equipmentSetBonus.deleteMany();
  await prisma.equipmentSet.deleteMany();

  const game = await prisma.game.upsert({
    where: {
      slug: 'nioh-3',
    },
    update: {
      name: '仁王3',
    },
    create: {
      id: 'game-nioh-3',
      name: '仁王3',
      slug: 'nioh-3',
    },
  });
  
  const gameVersion = await prisma.gameVersion.upsert({
    where: {
      gameId_version: {
        gameId: game.id,
        version: 'Demo 0.1',
      },
    },
    update: {
      isCurrent: true,
      status: 'active',
    },
    create: {
      id: 'game-version-demo-01',
      gameId: game.id,
      version: 'Demo 0.1',
      name: '演示版本',
      isCurrent: true,
      status: 'active',
    },
  });

  await prisma.equipmentSet.create({
    data: {
      id: 'set-001',
      name: '紫电套装',
      description: '演示用套装数据',
      gameVersionId: gameVersion.id,
  
      bonuses: {
        create: [
          {
            requiredCount: 2,
            name: '紫电之力',
            description: '演示套装效果：提高攻击能力。',
          },
          {
            requiredCount: 4,
            name: '紫电觉醒',
            description: '演示套装效果：强化战斗能力。',
          },
        ],
      },
    },
  });

  await prisma.equipment.createMany({
    data: [
      {
        id: 'weapon-001',
        name: '紫电太刀',
        category: 'weapon',
        slot: 'sword',
        rarity: 'legendary',
        level: 150,
        description: '以迅捷攻击和高爆发为特色的演示武器。',
        icon: '⚔️',
        source: 'BuildMind Demo',
        verified: false,
        setId: 'set-001',
        gameVersionId: gameVersion.id,
      },
      {
        id: 'weapon-002',
        name: '苍龙双刀',
        category: 'weapon',
        slot: 'dual_swords',
        rarity: 'epic',
        level: 145,
        description: '强调高速连击的演示武器。',
        icon: '⚔️',
        source: 'BuildMind Demo',
        verified: false,
        gameVersionId: gameVersion.id,
      },
      {
        id: 'armor-001',
        name: '玄铁头盔',
        category: 'armor',
        slot: 'helmet',
        rarity: 'legendary',
        level: 150,
        description: '具有较高防御能力的演示头盔。',
        icon: '🪖',
        source: 'BuildMind Demo',
        verified: false,
        gameVersionId: gameVersion.id,
      },
    ],
  });

  await prisma.equipmentStat.createMany({
    data: [
      { equipmentId: 'weapon-001', name: '攻击力', value: '320', sortOrder: 1 },
      { equipmentId: 'weapon-001', name: '暴击率', value: '8%', sortOrder: 2 },
      { equipmentId: 'weapon-002', name: '攻击力', value: '265', sortOrder: 1 },
      {
        equipmentId: 'weapon-002',
        name: '攻击速度',
        value: '18%',
        sortOrder: 2,
      },
      { equipmentId: 'armor-001', name: '防御力', value: '120', sortOrder: 1 },
      { equipmentId: 'armor-001', name: '生命值', value: '180', sortOrder: 2 },
    ],
  });

  await prisma.equipmentAffix.createMany({
    data: [
      {
        equipmentId: 'weapon-001',
        name: '攻击强化',
        description: '提高攻击能力。',
        value: '+12%',
      },
      {
        equipmentId: 'weapon-001',
        name: '暴击强化',
        description: '提高暴击相关能力。',
        value: '+8%',
      },
      {
        equipmentId: 'weapon-002',
        name: '连击强化',
        description: '提高连续攻击能力。',
        value: '+10%',
      },
      {
        equipmentId: 'armor-001',
        name: '生命强化',
        description: '提高角色生命值。',
        value: '+8%',
      },
    ],
  });

  console.log('BuildMind equipment seed completed.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

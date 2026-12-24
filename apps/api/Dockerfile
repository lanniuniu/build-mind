FROM node:26-bookworm-slim

WORKDIR /app

# 安装 pnpm
RUN npm install -g pnpm@11.25.0

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

# 复制 Monorepo
COPY . .

# 安装依赖
RUN pnpm install --frozen-lockfile

# Prisma 生成需要 DATABASE_URL，但构建阶段不连接数据库
ENV DATABASE_URL="mysql://build:build@127.0.0.1:3306/buildmind"

# 生成 Prisma Client
RUN pnpm --filter api exec prisma generate

# 编译 NestJS
RUN pnpm --filter api build

# API 端口
EXPOSE 4000

CMD ["pnpm", "--filter", "api", "start:prod"]
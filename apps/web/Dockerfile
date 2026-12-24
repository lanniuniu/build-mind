
# ---------- Build ----------
FROM node:26-bookworm-slim AS builder

WORKDIR /app

RUN npm install -g pnpm@11.25.0

COPY . .

ARG NEXT_PUBLIC_API_BASE_URL=/buildmind/api/v1
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}

RUN pnpm install --frozen-lockfile

RUN pnpm --filter web build


# ---------- Runtime ----------
FROM nginx:1.27-alpine AS runner

COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=builder /app/apps/web/out /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

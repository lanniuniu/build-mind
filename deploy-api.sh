```bash
#!/usr/bin/env bash

set -euo pipefail

# ==========================================
# BuildMind API Deployment
# ==========================================

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

IMAGE="buildmind-api"
CONTAINER="buildmind_api"

COMPOSE=(docker compose --project-directory infra -f infra/docker-compose.yml)

echo "=========================================="
echo " BuildMind API Deployment"
echo "=========================================="

# 1. 拉取代码
echo ""
echo "[1/5] Pull latest code..."

git pull --ff-only origin main

TAG=$(git rev-parse --short HEAD)

echo "Commit: ${TAG}"

# 2. 构建新镜像
echo ""
echo "[2/5] Build API image..."

docker build \
  -f apps/api/Dockerfile \
  -t "${IMAGE}:${TAG}" \
  -t "${IMAGE}:local" \
  .

# 3. 替换 API 容器
echo ""
echo "[3/5] Restart API container..."

"${COMPOSE[@]}" up -d --no-build api

# 4. 检查 API 状态
echo ""
echo "[4/5] Check API container..."

sleep 5

STATUS=$(docker inspect \
  --format '{{.State.Status}}' \
  "$CONTAINER")

if [ "$STATUS" != "running" ]; then
  echo "ERROR: API container is not running!"
  docker logs --tail 100 "$CONTAINER" || true
  exit 1
fi

if ! docker logs --tail 100 "$CONTAINER" 2>&1 \
  | grep -q "Nest application successfully started"; then
  echo "ERROR: Nest startup success message not found!"
  docker logs --tail 100 "$CONTAINER" || true
  exit 1
fi

echo "API started successfully."

# 5. 清理旧资源
echo ""
echo "[5/5] Cleanup..."

docker container prune -f
docker image prune -a -f
docker builder prune -a -f

echo ""
echo "=========================================="
echo " Deployment completed!"
echo " Image: ${IMAGE}:${TAG}"
echo " Container: ${CONTAINER}"
echo "=========================================="

echo ""
echo "Latest API logs:"
docker logs --tail 30 "$CONTAINER"
```
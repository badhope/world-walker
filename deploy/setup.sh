#!/usr/bin/env bash
# StarBridge（星桥）原生部署脚本 — Ubuntu 24.04 / 腾讯云轻量服务器
# 仅用于首次部署或修复服务；日常更新代码后重启 starbridge 服务即可。
set -euo pipefail

DOMAIN="starbridge.badhope.top"
APP_DIR="/opt/starbridge"
BACKEND_DIR="$APP_DIR/backend"
FRONTEND_DIR="$APP_DIR/frontend"
ENV_FILE="$BACKEND_DIR/.env.production"
NGINX_SITE="/etc/nginx/sites-available/$DOMAIN"
NGINX_LINK="/etc/nginx/sites-enabled/$DOMAIN"
CERT_DIR="/etc/letsencrypt/live/$DOMAIN"
ACME_ROOT="/var/www/letsencrypt"
DB_NAME="starbridge"
DB_USER="starbridge"
NODE_BIN="/home/ubuntu/.nvm/versions/node/v24.23.0/bin/node"

if [ "$(id -u)" -ne 0 ]; then
  echo "请用 root 运行本脚本" >&2
  exit 1
fi
if [ ! -x "$NODE_BIN" ]; then
  echo "找不到 Node：$NODE_BIN" >&2
  exit 1
fi
if [ ! -f "$BACKEND_DIR/dist/app.js" ] || [ ! -f "$FRONTEND_DIR/index.html" ]; then
  echo "发布包不完整：缺少 backend/dist/app.js 或 frontend/index.html" >&2
  exit 1
fi

echo "[1/7] 安装 PostgreSQL 与 certbot（不动已有 nginx 配置和 Spark/OpenClaw 目录）"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq postgresql certbot >/dev/null

echo "[2/7] 准备环境变量 .env.production"
umask 077
mkdir -p "$BACKEND_DIR"
if [ ! -f "$ENV_FILE" ]; then
  DB_PASS="$(openssl rand -hex 20)"
  COOKIE_SECRET="$(openssl rand -hex 32)"
  cat > "$ENV_FILE" <<EOF
NODE_ENV=production
API_PORT=3050
POSTGRES_DATABASE_URL=postgresql://${DB_USER}:${DB_PASS}@127.0.0.1:5432/${DB_NAME}
COOKIE_SECRET=${COOKIE_SECRET}
CORS_ORIGIN=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_CALLBACK_PATH=https://${DOMAIN}/oauth/github/callback
GITHUB_REDIRECT_PATH=https://${DOMAIN}/
GITEE_CLIENT_ID=
GITEE_CLIENT_SECRET=
GITEE_CALLBACK_PATH=https://${DOMAIN}/oauth/gitee/callback
GITEE_REDIRECT_PATH=https://${DOMAIN}/
EOF
fi
DB_PASS="$(sed -n 's#^POSTGRES_DATABASE_URL=postgresql://starbridge:\([^@]*\)@127\.0\.0\.1:5432/starbridge$#\1#p' "$ENV_FILE")"
if [ -z "$DB_PASS" ]; then
  echo "无法从 $ENV_FILE 解析数据库密码，请检查 POSTGRES_DATABASE_URL 格式" >&2
  exit 1
fi
chown ubuntu:ubuntu "$ENV_FILE"
chmod 600 "$ENV_FILE"
# 环境文件保持 600 即可；后续交给 PostgreSQL/Nginx 的配置文件必须恢复常规可读权限
umask 022

echo "[3/7] 初始化 PostgreSQL（低内存参数）并导入表结构"
PG_VER="$(pg_lsclusters -h | awk 'NR==1{print $1}')"
PG_CLUSTER="$(pg_lsclusters -h | awk 'NR==1{print $2}')"
if [ -z "$PG_VER" ]; then
  echo "未找到 PostgreSQL 集群" >&2
  exit 1
fi
mkdir -p "/etc/postgresql/${PG_VER}/${PG_CLUSTER}/conf.d"
chmod 755 "/etc/postgresql/${PG_VER}/${PG_CLUSTER}/conf.d"
cat > "/etc/postgresql/${PG_VER}/${PG_CLUSTER}/conf.d/99-starbridge.conf" <<EOF
# StarBridge：2GB 小内存主机专用保守配置
listen_addresses = 'localhost'
port = 5432
max_connections = 30
shared_buffers = 32MB
effective_cache_size = 256MB
work_mem = 2MB
maintenance_work_mem = 32MB
wal_buffers = 1MB
min_wal_size = 64MB
max_wal_size = 256MB
EOF
chown postgres:postgres "/etc/postgresql/${PG_VER}/${PG_CLUSTER}/conf.d/99-starbridge.conf"
chmod 644 "/etc/postgresql/${PG_VER}/${PG_CLUSTER}/conf.d/99-starbridge.conf"
systemctl enable postgresql >/dev/null 2>&1 || true
pg_ctlcluster "$PG_VER" "$PG_CLUSTER" restart

if ! runuser -u postgres -- psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1; then
  runuser -u postgres -- psql -v ON_ERROR_STOP=1 -c "CREATE ROLE ${DB_USER} LOGIN PASSWORD '${DB_PASS}';" >/dev/null
else
  runuser -u postgres -- psql -v ON_ERROR_STOP=1 -c "ALTER ROLE ${DB_USER} WITH LOGIN PASSWORD '${DB_PASS}';" >/dev/null
fi
if ! runuser -u postgres -- psql -tAc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1; then
  runuser -u postgres -- createdb -O "$DB_USER" "$DB_NAME"
fi
PGPASSWORD="$DB_PASS" psql -h 127.0.0.1 -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 -f "$BACKEND_DIR/createTables.sql" >/dev/null

echo "[4/7] 安装后端 systemd 服务并启动"
chown -R root:root "$APP_DIR"
find "$APP_DIR" -type d -exec chmod 755 {} +
find "$APP_DIR" -type f -exec chmod 644 {} +
chown ubuntu:ubuntu "$ENV_FILE"
chmod 600 "$ENV_FILE"
install -m 644 "$APP_DIR/deploy/starbridge.service" /etc/systemd/system/starbridge.service
systemctl daemon-reload
systemctl enable starbridge >/dev/null 2>&1 || true
systemctl restart starbridge

echo "[5/7] 配置 Nginx HTTP 入口并签发 Let's Encrypt 证书"
mkdir -p "$ACME_ROOT"
chmod 755 "$ACME_ROOT"
install -m 644 "$APP_DIR/deploy/nginx-starbridge.http.conf" "$NGINX_SITE"
ln -sfn "../sites-available/$DOMAIN" "$NGINX_LINK"
nginx -t
if systemctl is-active --quiet nginx; then
  systemctl reload nginx
else
  systemctl enable nginx >/dev/null 2>&1 || true
  systemctl start nginx
fi
if [ ! -f "$CERT_DIR/fullchain.pem" ]; then
  certbot certonly --webroot -w "$ACME_ROOT" -d "$DOMAIN" \
    --non-interactive --agree-tos --register-unsafely-without-email --keep-until-expiring
fi
systemctl enable --now certbot.timer >/dev/null 2>&1 || true

echo "[6/7] 启用生产 HTTPS 配置并重载 Nginx"
install -m 644 "$APP_DIR/deploy/nginx-starbridge.https.conf" "$NGINX_SITE"
nginx -t
systemctl reload nginx

echo "[7/7] 健康检查"
for _ in $(seq 1 20); do
  if curl -fsS -m 2 http://127.0.0.1:3050/api/health >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
curl -fsS -m 5 http://127.0.0.1:3050/api/health
echo
curl -fsS -m 8 --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/api/health"
echo
curl -fsS -m 8 --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/" | grep -q "StarBridge" && echo "首页 OK"
echo "StarBridge 部署完成：https://$DOMAIN"
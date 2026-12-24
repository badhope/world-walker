# StarBridge 线上生产部署（标准 443）

**线上地址：<https://starbridge.badhope.top>**

## 架构

- 域名 `starbridge.badhope.top` A 记录指向腾讯云轻量服务器 `152.136.227.85`（Ubuntu 24.04，2GB）。
- Nginx（系统服务，root）：监听 `80` / `443`，`80` 跳转 `443`；`443` 直接提供静态前端，并把 `/api`、`/oauth` 反代到 `127.0.0.1:3051`。同时保留同机 `8080` 端口的 `vehicle-management` 站点。
- 后端：`/home/ubuntu/starbridge-public/backend`，`starbridge-public-backend.service`（ubuntu `systemd --user`），监听 `3051`，连接本机 PostgreSQL `127.0.0.1:5432`。
- 前端静态文件：`/home/ubuntu/starbridge-public/frontend`。
- 证书：Let's Encrypt，DNS-01（acme-dns）签发，目录 `/home/ubuntu/starbridge-public/certbot/config/live/starbridge.badhope.top/`。
- 续期：`starbridge-cert-renew.timer`（ubuntu `systemd --user`）调用 certbot，`--deploy-hook` 执行 `reload-nginx.sh`；通过 `/etc/sudoers.d/starbridge-nginx-reload` 仅允许 ubuntu 免密执行 `systemctl reload nginx`。
- 生产 env：`/home/ubuntu/starbridge-public/backend/.env.production`，所有公开 URL 均为 `https://starbridge.badhope.top`（不带端口）。

## 部署文件

- `nginx-starbridge.conf` → `/etc/nginx/sites-available/starbridge.badhope.top`，软链到 `/etc/nginx/sites-enabled/`
- `starbridge-public-backend.service` → `/home/ubuntu/.config/systemd/user/starbridge-public-backend.service`
- `starbridge-cert-renew.service` / `starbridge-cert-renew.timer` → `/home/ubuntu/.config/systemd/user/`
- `reload-nginx.sh` → `/home/ubuntu/starbridge-public/deploy/reload-nginx.sh`
- `acme-dns-hook.py` → certbot DNS-01 校验钩子

## 检查

```bash
curl https://starbridge.badhope.top/api/health

# 在 ubuntu 用户下
systemctl --user status starbridge-public-backend starbridge-cert-renew.timer
journalctl --user -u starbridge-public-backend -n 50 --no-pager
```

## 更新

- 改前端静态文件：替换 `/home/ubuntu/starbridge-public/frontend` 内容，Nginx 直接读取，无需重启。
- 改后端：更新 `/home/ubuntu/starbridge-public/backend/dist`（及依赖），然后 `systemctl --user restart starbridge-public-backend`。
- 改 Nginx：`nginx -t && systemctl reload nginx`。
- GitHub OAuth App：
  - Homepage URL：`https://starbridge.badhope.top`
  - Authorization callback URL：`https://starbridge.badhope.top/oauth/github/callback`

## 续期检查

```bash
systemctl --user list-timers starbridge-cert-renew.timer
certbot renew --dry-run --config-dir /home/ubuntu/starbridge-public/certbot/config --work-dir /home/ubuntu/starbridge-public/certbot/work --logs-dir /home/ubuntu/starbridge-public/certbot/logs
```
# StarBridge 线上 8011 端口部署（当前生产）

2026-12-24 起，StarBridge 正式上线在协作者腾讯云轻量服务器 `152.136.227.85`：

**线上地址：<https://starbridge.badhope.top:8011>**

## 为什么是 8011

`starbridge.badhope.top` 解析到中国大陆服务器的域名未备案，腾讯云会拦截 80/443（HTTP-01 会失败，外部访问 443 被 reset）。同一台机器上 8011 已在轻量防火墙放行，实测外部节点可正常 HTTPS 访问，因此改用 8011，并通过 DNS-01 签发证书。

备案完成或接入备案后，可以改回 443 + Nginx 方案（`deploy/setup.sh` 与 `nginx-starbridge.https.conf`），同时需要更新 GitHub OAuth 回调与 `GITHUB_*` 环境变量。

## 线上进程（不碰 OpenClaw / Nginx / 旧 starbridge 服务）

- 旧 `starbridge.service`（root，3050）保持不动，供回滚；实际对外请求由下面的用户态服务处理。
- `starbridge-public-backend.service`（ubuntu systemd --user）：工作目录 `/home/ubuntu/starbridge-public/backend`，监听 `3051`，使用同库 PostgreSQL `127.0.0.1:5432`。
- `starbridge-public-edge.service`（ubuntu systemd --user）：`edge.mjs`，监听 `0.0.0.0:8011` HTTPS，静态前端 + `/api`、`/oauth` 反代到 `127.0.0.1:3051`。
- `starbridge-cert-renew.timer`（ubuntu systemd --user）：每天 03:17 / 15:17 尝试续期证书，续期后重启 edge。
- OpenClaw gateway（`127.0.0.1:30204`）未改动。

`ubuntu` 已开启 linger，用户态服务可随开机启动。

## 证书与自动续期

- 证书目录：`/home/ubuntu/starbridge-public/certbot/config/live/starbridge.badhope.top/`
- 签发方式：Let's Encrypt DNS-01，通过 **acme-dns** 自动更新 TXT。
- DNSPod 记录：`_acme-challenge.starbridge` CNAME → `db74c5ff-28b4-4fd7-bb8e-9476f6932543.auth.acme-dns.io`（主账号下；不要删除）。
- acme-dns 账号凭据只存在服务器 `/home/ubuntu/starbridge-public/acme-dns/account.json`（600），不在仓库内。
- 续期 dry-run 已通过。

## 配置

- 生产 env：`/home/ubuntu/starbridge-public/backend/.env.production`（600，不复述密钥）
- `GITHUB_CALLBACK_PATH` / `GITHUB_REDIRECT_PATH` 以及 Gitee 对应变量均带 `:8011`
- GitHub OAuth App（badhope 所有）Homepage 与 Redirect URI 已更新为 `:8011`
- Gitee OAuth 尚未配置，前端登录入口与平台切换在北京构建时通过 `VITE_GITEE_ENABLED` 默认隐藏；以后配置好后构建时设 `VITE_GITEE_ENABLED=true`

## 常用检查

```bash
# 线上健康检查
curl https://starbridge.badhope.top:8011/api/health

# 服务状态（在 ubuntu 用户下）
systemctl --user status starbridge-public-backend starbridge-public-edge starbridge-cert-renew.timer
journalctl --user -u starbridge-public-edge -n 50 --no-pager

# 更新前端静态文件后（edge 直接读取 frontend 目录，无需重启；改动后端/edge 才重启）
systemctl --user restart starbridge-public-edge
```
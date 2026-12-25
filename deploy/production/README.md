# StarBridge 线上生产部署（标准 443 · 国内稳定访问）

**线上地址：<https://starbridge.badhope.top>**

## 架构

国内访问采用「香港 443 入口 → SSH 反向隧道 → 北京源站」结构。`badhope.top` 未备案，大陆服务器直接暴露 443 存在按 SNI 拦截的风险，因此由香港节点承接标准 443，源站和数据仍留在北京。

- **域名**：`starbridge.badhope.top` 的 A 记录指向香港入口 `83.229.127.54`（TTL 600）。`_acme-challenge.starbridge` 的 acme-dns CNAME 保留给北京源站的 DNS-01 续期。
- **香港入口**：Nginx 监听 `80` / `443`。`80` 将 HTTP 跳转到 HTTPS，并保留 `/.well-known/acme-challenge/`（webroot `/var/www/certbot`）给 HTTP-01 续期；`443` 终结 TLS 后，普通请求反代到 `https://127.0.0.1:18444`（`proxy_ssl_name starbridge.badhope.top`），`/s/` 分享预览经 `127.0.0.1:18445` 直连北京后端 `3051`，`/index.html` 在入口覆盖 `Cache-Control: no-cache, must-revalidate`。
- **反向隧道**：北京源站 `ubuntu` 用户的 `starbridge-hk-tunnel.service`（`systemd --user`）使用 `/home/ubuntu/.ssh/id_ed25519_starbridge_hk` 连接香港 `root@83.229.127.54:53631`，同时建立 `-R 127.0.0.1:18444:127.0.0.1:443`（香港回环 `18444` → 北京 Nginx `443`）与 `-R 127.0.0.1:18445:127.0.0.1:3051`（香港回环 `18445` → 北京后端 `3051`）；`Restart=always` 断线自动重连。
- **北京源站**：`152.136.227.85`（Ubuntu 24.04，2GB）。Nginx 仍监听 `80` / `443`，`443` 提供静态前端，并把 `/api`、`/oauth`、`/s/` 反代到 `127.0.0.1:3051`，`index.html` 使用 `Cache-Control: no-cache, must-revalidate`；它同时作为香港入口普通请求的回源和 DNS 缓存过渡期的直连后备。同机 `8080` 端口的 `vehicle-management` 站点保持不变。
- **后端**：`/home/ubuntu/starbridge-public/backend`，`starbridge-public-backend.service`（ubuntu `systemd --user`），监听 `3051`，连接本机 PostgreSQL `127.0.0.1:5432`。
- **前端静态文件**：`/home/ubuntu/starbridge-public/frontend`。
- **证书**：
  - 香港入口：`/etc/letsencrypt/live/starbridge.badhope.top/`，Let's Encrypt HTTP-01（webroot `/var/www/certbot`），`certbot.timer` 自动续期并重载 Nginx。
  - 北京源站：`/home/ubuntu/starbridge-public/certbot/config/live/starbridge.badhope.top/`，Let's Encrypt DNS-01（acme-dns），`starbridge-cert-renew.timer` 自动续期并执行 `reload-nginx.sh`；通过 `/etc/sudoers.d/starbridge-nginx-reload` 仅允许 ubuntu 免密执行 `systemctl reload nginx`。
- **生产 env**：`/home/ubuntu/starbridge-public/backend/.env.production`，所有公开 URL 均为 `https://starbridge.badhope.top`（不带端口）。
- **GitHub OAuth App**：Homepage URL `https://starbridge.badhope.top`；Authorization callback URL `https://starbridge.badhope.top/oauth/github/callback`。切换入口后无需改回调地址。
- **GitHub 接口中转**：北京源站直连 GitHub 偶发 10 秒级超时。香港入口运行 `starbridge-github-proxy.service`（`/usr/local/lib/starbridge/github-connect-proxy.py`），只监听 `127.0.0.1:18446`，仅允许 CONNECT `github.com:443`、`api.github.com:443`；北京 `starbridge-github-tunnel.service` 通过现有香港 SSH 把北京回环 `18446` 转发到香港回环 `18446`。后端 `.env.production` 设 `GITHUB_PROXY_URL=http://127.0.0.1:18446`、`GITHUB_HTTP_TIMEOUT_MS=15000`，OAuth 换票与带用户令牌的接口优先走香港、失败自动切回直连；匿名仓库元数据请求保持直连优先，避免消耗香港 IP 的 GitHub 匿名配额。

## 部署文件

北京源站（`ubuntu` 用户）：

- `nginx-starbridge.conf` → `/etc/nginx/sites-available/starbridge.badhope.top`，软链到 `/etc/nginx/sites-enabled/`
- `starbridge-public-backend.service` → `/home/ubuntu/.config/systemd/user/starbridge-public-backend.service`
- `starbridge-hk-tunnel.service` → `/home/ubuntu/.config/systemd/user/starbridge-hk-tunnel.service`
- `starbridge-github-tunnel.service` → `/home/ubuntu/.config/systemd/user/starbridge-github-tunnel.service`
- `starbridge-cert-renew.service` / `starbridge-cert-renew.timer` → `/home/ubuntu/.config/systemd/user/`
- `reload-nginx.sh` → `/home/ubuntu/starbridge-public/deploy/reload-nginx.sh`
- `acme-dns-hook.py` → certbot DNS-01 校验钩子

香港入口（`root`）：

- `nginx-starbridge-hk.conf` → `/etc/nginx/sites-available/starbridge-hk`，软链到 `/etc/nginx/sites-enabled/starbridge-hk`
- `github-connect-proxy.py` → `/usr/local/lib/starbridge/github-connect-proxy.py`
- `starbridge-github-proxy.service` → `/etc/systemd/system/starbridge-github-proxy.service`

## 检查

```bash
# 公共入口（应解析到 83.229.127.54 并返回 200）
curl -sS https://starbridge.badhope.top/api/health
curl -sSI https://starbridge.badhope.top/s/7 | head -8
curl -sSI https://starbridge.badhope.top/index.html | grep -i cache-control
curl -sS 'https://starbridge.badhope.top/api/card?type=GitHub&start=0' | head -c 300

# 香港入口（root）
nginx -t && systemctl is-active nginx certbot.timer
systemctl is-active starbridge-github-proxy.service
ss -lntp | grep -E "1844[456]"
tail -n 30 /var/log/nginx/starbridge-hk.err

# 北京源站（ubuntu）
systemctl --user status starbridge-public-backend starbridge-hk-tunnel starbridge-github-tunnel starbridge-cert-renew.timer
ss -ltn | grep 18446
curl -sS -x http://127.0.0.1:18446 -o /dev/null -m 15 -w "%{http_code} %{time_total}\n" -X POST https://github.com/login/oauth/access_token
journalctl --user -u starbridge-public-backend -n 50 --no-pager
journalctl --user -u starbridge-hk-tunnel -n 50 --no-pager
```

## 更新

- 改香港入口 Nginx：更新香港 `/etc/nginx/sites-available/starbridge-hk`，执行 `nginx -t && systemctl reload nginx`。
- 改隧道：修改 `/home/ubuntu/.config/systemd/user/starbridge-hk-tunnel.service` 后执行 `systemctl --user daemon-reload && systemctl --user restart starbridge-hk-tunnel`。
- 改 GitHub 中转：更新香港 `github-connect-proxy.py` 后 `systemctl restart starbridge-github-proxy`；北京侧修改 `starbridge-github-tunnel.service` 后执行 `systemctl --user daemon-reload && systemctl --user restart starbridge-github-tunnel`。只在 GitHub 访问异常时启用，确保代理只监听 `127.0.0.1`。
- 改前端静态文件：替换 `/home/ubuntu/starbridge-public/frontend` 内容，Nginx 直接读取，无需重启。
- 改后端：更新 `/home/ubuntu/starbridge-public/backend/dist`（及依赖），然后 `systemctl --user restart starbridge-public-backend`。
- 改北京源站 Nginx：`nginx -t && systemctl reload nginx`。
- 修改 DNS：在腾讯云云解析 `badhope.top` 中保持 `starbridge` A 记录指向 `83.229.127.54`，不要改动 `_acme-challenge.starbridge`。

## 续期检查

```bash
# 香港入口
certbot renew --dry-run --cert-name starbridge.badhope.top
systemctl list-timers certbot.timer

# 北京源站（ubuntu）
systemctl --user list-timers starbridge-cert-renew.timer
certbot renew --dry-run --config-dir /home/ubuntu/starbridge-public/certbot/config --work-dir /home/ubuntu/starbridge-public/certbot/work --logs-dir /home/ubuntu/starbridge-public/certbot/logs
```
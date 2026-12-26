# StarBridge 星桥 · Windows 客户端

一个轻量的 Electron 桌面壳：打开后直接是星桥桌面版项目广场，像本地软件一样有自己的窗口、任务栏图标与快捷键，不需要在浏览器标签里翻找。前端更新会自动生效，不必为每次网页改动重装客户端。

## 它做了什么

- **站内与 OAuth 留在窗口内**：星桥站内导航、GitHub / Gitee 登录与回调都在同一窗口完成；其他外部链接（仓库主页、Issue 等）交给系统默认浏览器。
- **单实例与窗口记忆**：重复双击只唤起已有窗口；记住上次的窗口大小与位置，多显示器拔掉后会自动回到可见区域。
- **常用快捷键**：`F5` / `Ctrl+R` 刷新，`Alt+←` / `Alt+→` 后退 / 前进；右键菜单有剪切、复制、粘贴、全选、在浏览器中打开链接、后退与刷新。
- **断网兜底**：主页面连不上时显示「子夜星图」深色离线页「网络暂时走远了」，点「重新连接」或网络恢复后自动回到广场。
- **轻量安全设置**：开启 `contextIsolation`、`sandbox`，关闭 `nodeIntegration`，拒绝摄像头/麦克风/定位等权限请求，只放行 HTTPS 导航。
- **Windows 安装版与便携版**：安装版可选目录、创建桌面与开始菜单快捷方式；单文件便携版双击即用；免安装 zip 解压后运行 `StarBridge.exe`。

## 本地运行与打包

```bash
cd desktop
npm install
npm start                  # 本地开发运行（Linux 下需要图形环境或 xvfb-run）
npm run package:win        # 生成 Windows x64 便携目录与 zip
npm run dist:win           # 生成 Windows NSIS 安装包 + 便携版 exe
```

产物位于 `desktop/release/`：

- `StarBridge-Setup-1.0.0-win-x64.exe`（NSIS 安装包）
- `StarBridge-1.0.0-win-x64-portable.exe`（单文件便携版）
- `StarBridge-1.0.0-win-x64-portable.zip`（免安装目录版，解压后运行 `StarBridge.exe`）

在 Linux 上打包 Windows 安装包需要可用的 Wine：可安装 `wine64`，或把便携 Wine 目录通过 `ELECTRON_BUILDER_WINE_TOOLSET_DIR` 指给 electron-builder（需先在 Wine 前缀补齐 x86 Common Controls v6）；使用 `ELECTRON_MIRROR` / `ELECTRON_BUILDER_BINARIES_MIRROR` 可切换下载镜像。

## 版本

- 客户端版本：`1.0.0`
- 加载站点：`https://starbridge.badhope.top/`
- 应用 ID：`top.badhope.starbridge`
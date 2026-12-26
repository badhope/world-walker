# StarBridge 星桥 · Android 客户端

一个轻量的原生 WebView 外壳：打开桌面图标后直接进入星桥移动版项目广场，不用每次在浏览器里找网址。应用本身不保存密码，登录走 GitHub / Gitee OAuth，账号、项目与回赞记录都和网页版同步。

## 它做了什么

- **站内留在应用内**：项目广场、项目详情、分享落地页、发布/编辑仓库都在 WebView 内完成；顶部 3dp 黄铜进度条提示加载。
- **OAuth 登录不跳出**：从站内跳转到 GitHub / Gitee 登录时，登录页与回调留在应用内，回跳后 cookie 直接生效；其他外部仓库链接则交给系统浏览器打开。
- **分享链接唤起 App**：已配置 `https://starbridge.badhope.top/*` 的 App Links（`autoVerify`），安装后朋友发来的 `/s/:id` 项目链接可直接在星桥 App 里打开；域名下托管了 `.well-known/assetlinks.json` 用于校验。
- **断网兜底**：主页面加载失败时显示「子夜星图」深色离线页「星桥暂时没有连上」，点「重新连接」直接重试。
- **返回键**：先网页后退，到首页后再按一次退出；断网页按返回键先收起离线页。

## 构建

需要 JDK 17 与 Android SDK（`platforms;android-35`、`build-tools;35.0.0`）。不依赖 Gradle 或 AndroidX，直接用 `aapt2` + `javac` + `d8` + `apksigner` 出包。

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
export SB_KEYSTORE="$HOME/.starbridge/signing/starbridge-release.jks"
export SB_KEYSTORE_PASS='...'
export SB_KEY_PASS='...'

./android/build.sh
# 产物：dist/android/StarBridge-1.0.0-android.apk
```

签名 keystore **绝不提交到仓库**；当前发布的 1.0.0 安装包由维护者本地私有 keystore 签名，其证书 SHA-256 指纹记录在 `frontend/public/.well-known/assetlinks.json`，后续升级请继续使用同一 keystore，否则已安装用户无法直接覆盖安装，App Links 也会失效。

## 版本

- `versionName`：`1.0.0`
- `versionCode`：`100`
- 包名：`top.badhope.starbridge`
- minSdk：24（Android 7.0），targetSdk：34
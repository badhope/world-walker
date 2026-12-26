#!/usr/bin/env bash
# 构建 StarBridge 星桥 Android WebView 客户端。
#
# 依赖：
#   - JDK 17（keytool / javac / jar）
#   - Android SDK：platforms;android-35、build-tools;35.0.0
#   - zip、zipalign、apksigner（后两者在 build-tools 内）
#
# 用法：
#   ANDROID_HOME=/path/to/sdk JAVA_HOME=/path/to/jdk17 \
#   SB_KEYSTORE=/path/to/starbridge-release.jks \
#   SB_KEYSTORE_PASS=... SB_KEY_PASS=... \
#   ./build.sh [输出目录]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-17-openjdk-amd64}"
PLATFORM_JAR="$ANDROID_HOME/platforms/android-35/android.jar"
BUILD_TOOLS="${BUILD_TOOLS:-$ANDROID_HOME/build-tools/35.0.0}"
VERSION_NAME="1.0.0"
VERSION_CODE="100"
OUT_DIR="${1:-$ROOT/../dist/android}"
BUILD_DIR="$ROOT/build"

for tool in "$BUILD_TOOLS/aapt2" "$BUILD_TOOLS/d8" "$BUILD_TOOLS/zipalign" "$BUILD_TOOLS/apksigner"; do
  [ -x "$tool" ] || { echo "缺少 Android build-tools 工具：$tool" >&2; exit 1; }
done
[ -f "$PLATFORM_JAR" ] || { echo "缺少 Android platform jar：$PLATFORM_JAR" >&2; exit 1; }
[ -x "$JAVA_HOME/bin/javac" ] || { echo "缺少 JDK：$JAVA_HOME" >&2; exit 1; }
: "${SB_KEYSTORE:?请设置 SB_KEYSTORE 指向签名 keystore（不要提交到仓库）}"
: "${SB_KEYSTORE_PASS:?请设置 SB_KEYSTORE_PASS}"
export SB_KEY_PASS="${SB_KEY_PASS:-$SB_KEYSTORE_PASS}"
export PATH="$JAVA_HOME/bin:$PATH"

rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/gen" "$BUILD_DIR/classes" "$BUILD_DIR/dex" "$OUT_DIR"

echo "==> aapt2 compile"
"$BUILD_TOOLS/aapt2" compile --dir "$ROOT/app/src/main/res" -o "$BUILD_DIR/res.zip"

echo "==> aapt2 link"
"$BUILD_TOOLS/aapt2" link \
  -I "$PLATFORM_JAR" \
  --manifest "$ROOT/app/src/main/AndroidManifest.xml" \
  --java "$BUILD_DIR/gen" \
  --min-sdk-version 24 \
  --target-sdk-version 34 \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME" \
  -o "$BUILD_DIR/base.apk" \
  "$BUILD_DIR/res.zip"

echo "==> javac"
mapfile -t SOURCES < <(find "$ROOT/app/src/main/java" "$BUILD_DIR/gen" -name '*.java' | sort)
"$JAVA_HOME/bin/javac" \
  -source 8 -target 8 -encoding UTF-8 \
  -bootclasspath "$PLATFORM_JAR" \
  -cp "$PLATFORM_JAR" \
  -d "$BUILD_DIR/classes" \
  "${SOURCES[@]}"

echo "==> d8"
"$JAVA_HOME/bin/jar" cf "$BUILD_DIR/classes.jar" -C "$BUILD_DIR/classes" .
"$BUILD_TOOLS/d8" --lib "$PLATFORM_JAR" --min-api 24 --output "$BUILD_DIR/dex" "$BUILD_DIR/classes.jar"

echo "==> package & align"
(
  cd "$BUILD_DIR"
  cp base.apk unsigned.apk
  zip -q -j unsigned.apk dex/classes.dex
  "$BUILD_TOOLS/zipalign" -f -p 4 unsigned.apk aligned.apk
)

APK_OUT="$OUT_DIR/StarBridge-${VERSION_NAME}-android.apk"
echo "==> sign"
"$BUILD_TOOLS/apksigner" sign \
  --ks "$SB_KEYSTORE" \
  --ks-key-alias "${SB_KEY_ALIAS:-starbridge}" \
  --ks-pass "env:SB_KEYSTORE_PASS" \
  --key-pass "env:SB_KEY_PASS" \
  --out "$APK_OUT" \
  "$BUILD_DIR/aligned.apk"

echo "==> verify"
"$BUILD_TOOLS/apksigner" verify --verbose "$APK_OUT" | sed -n '1,12p'
"$BUILD_TOOLS/aapt2" dump badging "$APK_OUT" | grep -E '^(package|application-label|sdkVersion|targetSdkVersion|launchable-activity)' || true
ls -lh "$APK_OUT"
echo "APK 已生成：$APK_OUT"
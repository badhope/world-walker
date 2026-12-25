<template>
  <footer class="m-footer">
    <div class="m-footer-brand">
      <BrandMark :size="24" class="m-footer-mark" />
      <span class="m-footer-name">StarBridge</span>
      <span class="m-footer-cn">星桥</span>
    </div>
    <p class="m-footer-slogan">星点成桥，互相点亮认真做的项目</p>
    <p class="m-footer-meta">Based on EachStar · GPL-3.0 · v{{ version }}</p>
    <div class="m-footer-actions">
      <a
        v-if="repoUrl"
        class="m-footer-link"
        :href="releaseUrl"
        target="_blank"
        rel="noopener noreferrer"
      >
        下载 App · 安卓 / Windows
      </a>
      <a
        v-if="repoUrl"
        class="m-footer-link"
        :href="repoUrl"
        target="_blank"
        rel="noopener noreferrer"
      >
        <AppIcon name="github" :size="14" />
        开源仓库
      </a>
      <button class="m-footer-link" type="button" @click="openPolicy">
        社区公约
      </button>
      <ShareButton label="分享本站" />
    </div>
  </footer>
</template>

<script>
import BrandMark from '@/components/BrandMark.vue'
import ShareButton from '@/components/ShareButton.vue'
import bus from '@/lib/bus.js'
import { siteConfig } from '@/config.js'

export default {
  components: { BrandMark, ShareButton },
  data() {
    return {
      repoUrl: siteConfig.repoUrl,
      releaseUrl: siteConfig.repoUrl
        ? `${siteConfig.repoUrl.replace(/\/$/, '')}/releases/latest`
        : '',
      version: siteConfig.version,
    }
  },
  methods: {
    openPolicy() {
      bus.emit('openPolicy')
    },
  },
}
</script>

<style scoped>
.m-footer {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  overflow: hidden;
  padding: 26px 20px calc(106px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: radial-gradient(
      360px 180px at 78% 0%,
      rgba(31, 63, 110, 0.26),
      transparent 72%
    ),
    linear-gradient(145deg, #101b31 0%, #132139 58%, #0d1729 100%);
  text-align: center;
}

.m-footer::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image: radial-gradient(
    rgba(255, 255, 255, 0.5) 1px,
    transparent 1.4px
  );
  background-size: 52px 46px;
  opacity: 0.13;
  pointer-events: none;
}

.m-footer > * {
  position: relative;
  z-index: 1;
}

.m-footer::after {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 2px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(31, 63, 110, 0.65) 30%,
    rgba(201, 155, 78, 0.72) 72%,
    transparent
  );
}

.m-footer-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #fbf7ee;
  font-family: var(--sb-font-display);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.m-footer-mark {
  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.24));
}

.m-footer-cn {
  color: var(--sb-gold-soft);
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.14em;
}

.m-footer-slogan {
  margin: 9px 0 0;
  color: rgba(243, 236, 221, 0.8);
  font-family: var(--sb-font-serif-cn);
  font-size: 13px;
  letter-spacing: 0.04em;
  line-height: 1.6;
}

.m-footer-meta {
  margin: 5px 0 0;
  color: rgba(243, 236, 221, 0.64);
  font-size: 11.5px;
}

.m-footer-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 14px;
}

.m-footer-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 36px;
  padding: 0 14px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  color: rgba(248, 241, 229, 0.9);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease;
}

.m-footer-link:active {
  background: rgba(255, 255, 255, 0.13);
  color: #ffffff;
}

.m-footer :deep(.share-trigger) {
  height: 36px;
  padding: 0 14px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  color: rgba(248, 241, 229, 0.9);
  font-size: 12.5px;
  font-weight: 600;
}

.m-footer :deep(.share-trigger:hover) {
  background: rgba(255, 255, 255, 0.13);
  color: #ffffff;
}

/* ===== 子夜星图主题：页脚深空余晖 ===== */

.m-footer {
  border-top: 1px solid rgba(243, 181, 74, 0.18);
  background:
    radial-gradient(360px 200px at 80% 0%, rgba(95, 214, 197, 0.17), transparent 72%),
    radial-gradient(320px 180px at 12% 100%, rgba(243, 181, 74, 0.14), transparent 72%),
    linear-gradient(145deg, #050f1b 0%, #0a1f35 56%, #06121f 100%);
}
.m-footer::after {
  height: 3px;
  background: linear-gradient(90deg, transparent 2%, rgba(95, 214, 197, 0.62) 22%, rgba(243, 181, 74, 0.88) 64%, transparent 98%);
  opacity: 0.9;
}
.m-footer-slogan { color: rgba(247, 240, 226, 0.84); }
.m-footer-link {
  border-color: rgba(255, 255, 255, 0.16);
  color: rgba(255, 244, 222, 0.88);
}
.m-footer-link:hover {
  border-color: rgba(243, 181, 74, 0.5);
  background: rgba(243, 181, 74, 0.12);
  color: #ffe4ad;
}
</style>
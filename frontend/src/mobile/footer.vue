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
        :href="repoUrl"
        target="_blank"
        rel="noopener noreferrer"
      >
        <AppIcon name="github" :size="14" />
        开源仓库
      </a>
      <ShareButton label="分享本站" />
    </div>
  </footer>
</template>

<script>
import BrandMark from '@/components/BrandMark.vue'
import ShareButton from '@/components/ShareButton.vue'
import { siteConfig } from '@/config.js'

export default {
  components: { BrandMark, ShareButton },
  data() {
    return {
      repoUrl: siteConfig.repoUrl,
      version: siteConfig.version,
    }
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
  color: #ffffff;
  font-size: 14px;
  font-family: var(--sb-font-display);
  font-size: 15.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: #fbf7ee;
}

.m-footer-mark {
  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.24));
}

.m-footer-cn {
  color: var(--sb-gold-soft);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.14em;
}

.m-footer-slogan {
  margin: 8px 0 0;
  color: rgba(243, 236, 221, 0.72);
  font-family: var(--sb-font-serif-cn);
  font-size: 12px;
  letter-spacing: 0.04em;
}

.m-footer-meta {
  margin: 4px 0 0;
  color: rgba(243, 236, 221, 0.48);
  font-size: 11px;
}

.m-footer-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 12px;
}

.m-footer-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0 11px;
  height: 30px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  color: rgba(236, 242, 255, 0.86);
  font-size: 11.5px;
  font-weight: 600;
}

.m-footer :deep(.share-trigger) {
  height: 30px;
  padding: 0 11px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  color: rgba(236, 242, 255, 0.86);
  font-size: 11.5px;
  font-weight: 600;
}

.m-footer :deep(.share-trigger:hover) {
  background: rgba(255, 255, 255, 0.13);
  color: #ffffff;
}
</style>
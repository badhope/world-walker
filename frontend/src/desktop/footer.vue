<template>
  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand">
        <BrandMark :size="26" class="footer-mark" />
        <span class="footer-name">StarBridge</span>
        <span class="footer-cn">星桥</span>
        <span class="footer-rule" aria-hidden="true"></span>
        <span class="footer-slogan">星点成桥，互相点亮认真做的项目</span>
      </div>
      <div class="footer-meta">
        <span>Based on EachStar · GPL-3.0</span>
        <span class="footer-dot">·</span>
        <span class="footer-version">v{{ version }}</span>
        <span class="footer-dot">·</span>
        <button class="footer-link footer-policy-btn" type="button" @click="openPolicy">
          社区公约
        </button>
        <template v-if="repoUrl">
          <span class="footer-dot">·</span>
          <a
            class="footer-link"
            :href="repoUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            <AppIcon name="github" :size="14" />
            开源仓库
          </a>
          <span class="footer-dot">·</span>
          <a
            class="footer-link"
            :href="releaseUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            下载 App
          </a>
        </template>
      </div>
    </div>
  </footer>
</template>

<script>
import BrandMark from '@/components/BrandMark.vue'
import bus from '@/lib/bus.js'
import { siteConfig } from '@/config.js'

export default {
  components: { BrandMark },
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
.site-footer {
  position: relative;
  margin-top: auto;
  overflow: hidden;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: radial-gradient(
      560px 220px at 86% 0%,
      rgba(31, 63, 110, 0.24),
      transparent 72%
    ),
    linear-gradient(135deg, #101b31 0%, #132139 55%, #0d1729 100%);
  color: rgba(243, 236, 221, 0.65);
}

.site-footer::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image: radial-gradient(
      rgba(255, 255, 255, 0.55) 1px,
      transparent 1.4px
    ),
    radial-gradient(rgba(255, 255, 255, 0.4) 1px, transparent 1.4px);
  background-position: 18px 8px, 47px 26px;
  background-size: 68px 58px, 104px 88px;
  opacity: 0.14;
  pointer-events: none;
}

.site-footer::after {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 2px;
  background: linear-gradient(
    90deg,
    transparent 4%,
    rgba(31, 63, 110, 0.7) 26%,
    rgba(201, 155, 78, 0.7) 74%,
    transparent 96%
  );
  pointer-events: none;
}

.footer-inner {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  min-height: 96px;
  padding-top: 22px;
  padding-bottom: 22px;
}

.footer-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 13px;
}

.footer-mark {
  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.24));
}

.footer-name {
  color: #fbf7ee;
  font-family: var(--sb-font-display);
  font-size: 15.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.footer-cn {
  color: var(--sb-gold-soft);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.14em;
}

.footer-rule {
  width: 1px;
  height: 12px;
  margin: 0 3px;
  background: rgba(201, 155, 78, 0.45);
}

.footer-slogan {
  overflow: hidden;
  color: rgba(243, 236, 221, 0.78);
  font-family: var(--sb-font-serif-cn);
  font-size: 13px;
  letter-spacing: 0.04em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.footer-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  color: rgba(243, 236, 221, 0.64);
  font-size: 12px;
  white-space: nowrap;
}

.footer-dot {
  color: rgba(255, 255, 255, 0.26);
}

.footer-version {
  font-family: var(--sb-mono);
  font-size: 11.5px;
  letter-spacing: 0.02em;
}

.footer-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: rgba(243, 236, 221, 0.84);
  font-weight: 600;
  transition: color 0.18s ease;
}

.footer-link:hover {
  color: #ffffff;
}

.footer-policy-btn {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
}

@media (max-width: 1180px) {
  .footer-inner {
    flex-wrap: wrap;
    row-gap: 10px;
  }
}

@media (max-width: 900px) {
  .footer-inner {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .footer-meta {
    flex-wrap: wrap;
    white-space: normal;
  }
}

/* ===== 子夜星图主题：页脚深空余晖 ===== */

.site-footer {
  border-top: 1px solid rgba(243, 181, 74, 0.18);
  background:
    radial-gradient(560px 240px at 86% 0%, rgba(95, 214, 197, 0.16), transparent 70%),
    radial-gradient(460px 220px at 8% 100%, rgba(243, 181, 74, 0.12), transparent 72%),
    linear-gradient(135deg, #050f1b 0%, #0a1e33 54%, #06121f 100%);
}
.site-footer::after {
  height: 3px;
  background: linear-gradient(90deg, transparent 2%, rgba(95, 214, 197, 0.62) 22%, rgba(243, 181, 74, 0.88) 64%, transparent 98%);
  opacity: 0.9;
}
.footer-slogan { color: rgba(247, 240, 226, 0.84); }
.footer-meta { color: rgba(208, 223, 239, 0.66); }
.footer-link { color: rgba(255, 244, 222, 0.86); }
.footer-link:hover { color: var(--sb-gold); }
</style>
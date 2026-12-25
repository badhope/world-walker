<template>
  <header class="site-header">
    <div class="container header-inner">
      <BrandLogo />

      <nav class="main-nav" aria-label="主导航">
        <button
          class="nav-tab"
          :class="{ active: active !== 'myrepo' }"
          type="button"
          @click="handleRepo"
        >
          <AppIcon name="compass" :size="16" />
          项目广场
        </button>
        <button
          class="nav-tab"
          :class="{ active: active === 'myrepo' }"
          type="button"
          @click="handleMyrepo"
        >
          <AppIcon name="user" :size="16" />
          我的仓库
        </button>
      </nav>

      <div class="header-actions">
        <div
          class="platform-switch"
          :class="{ 'is-loading': toggleCooldown }"
          role="group"
          aria-label="切换代码托管平台"
        >
          <button
            type="button"
            :class="{ active: type === 'GitHub' }"
            :disabled="toggleCooldown || type === 'GitHub'"
            @click="handleChangeType('GitHub')"
          >
            GitHub
          </button>
          <button
            v-if="giteeEnabled"
            type="button"
            :class="{ active: type === 'Gitee' }"
            :disabled="toggleCooldown || type === 'Gitee'"
            @click="handleChangeType('Gitee')"
          >
            Gitee
          </button>
        </div>
        <button
          class="sb-btn sb-btn-ghost sb-btn-sm help-trigger"
          type="button"
          @click="openHelp"
        >
          <AppIcon name="help" :size="16" />
          帮助
        </button>
        <ShareButton label="分享" />
        <User />
      </div>
    </div>
  </header>
</template>

<script>
import bus from '@/lib/bus.js'
import BrandLogo from '@/components/BrandLogo.vue'
import User from '@/desktop/user.vue'
import ShareButton from '@/components/ShareButton.vue'
import { getUserType, isLogin } from '@/api/login.js'
import { siteConfig } from '@/config'
import { nologinMessage } from '@/lib/msg.js'

export default {
  components: {
    BrandLogo,
    User,
    ShareButton,
  },
  props: {
    active: {
      type: String,
      default: 'repo',
    },
  },
  data() {
    return {
      type: getUserType(),
      giteeEnabled: siteConfig.giteeEnabled,
      toggleCooldown: false,
      cooldownTimer: null,
    }
  },
  mounted() {
    bus.on('afterUpdated', this.fetchData)
  },
  beforeUnmount() {
    bus.off('afterUpdated', this.fetchData)
    if (this.cooldownTimer) clearTimeout(this.cooldownTimer)
  },
  methods: {
    fetchData() {
      this.type = getUserType()
    },
    handleRepo() {
      this.$emit('changeRepo', false)
    },
    handleMyrepo() {
      if (isLogin()) {
        this.$emit('changeRepo', true)
      } else {
        nologinMessage()
      }
    },
    openHelp() {
      bus.emit('openHelp')
    },
    handleChangeType(target) {
      if (this.toggleCooldown || target === this.type) return
      this.toggleCooldown = true
      bus.emit('updateUser', target)
      this.cooldownTimer = setTimeout(() => {
        this.toggleCooldown = false
      }, 1400)
    },
  },
}
</script>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  border-bottom: 1px solid rgba(226, 219, 204, 0.96);
  background: linear-gradient(
    180deg,
    rgba(253, 251, 245, 0.985) 0%,
    rgba(250, 246, 238, 0.955) 100%
  );
  box-shadow: 0 10px 28px -26px rgba(20, 33, 58, 0.5);
  backdrop-filter: saturate(150%) blur(18px);
  -webkit-backdrop-filter: saturate(150%) blur(18px);
}

.site-header::before {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 2px;
  background: linear-gradient(
    90deg,
    transparent 4%,
    rgba(31, 63, 110, 0.42) 26%,
    rgba(31, 63, 110, 0.14) 52%,
    rgba(201, 155, 78, 0.72) 76%,
    transparent 96%
  );
  pointer-events: none;
}

.header-inner {
  display: flex;
  align-items: center;
  gap: 20px;
  height: 68px;
}

.main-nav {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin: 0 auto;
  padding: 4px;
  border: 1px solid rgba(20, 33, 58, 0.06);
  border-radius: 10px;
  background: #ece6d9;
}

.nav-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 38px;
  padding: 0 16px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--sb-muted);
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  transition: background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
}

.nav-tab:hover:not(.active) {
  color: var(--sb-ink);
}

.nav-tab.active {
  color: #fbf7ee;
  background: var(--sb-navy);
  box-shadow: inset 0 0 0 1px rgba(240, 223, 189, 0.14),
    0 6px 14px -8px rgba(16, 27, 49, 0.55);
}

.nav-tab.active .app-icon {
  color: var(--sb-gold);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.help-trigger {
  white-space: nowrap;
}

@media (max-width: 1020px) {
  .header-inner {
    gap: 12px;
  }

  .nav-tab {
    padding: 0 11px;
  }
}

@media (max-width: 860px) {
  .main-nav {
    margin-left: auto;
    margin-right: 0;
  }

  .header-actions .platform-switch {
    display: none;
  }
}

/* ===== 子夜星图主题：深色玻璃导航 ===== */
.site-header {
  border-bottom: 1px solid rgba(243, 181, 74, 0.18);
  background: linear-gradient(180deg, rgba(7, 20, 35, 0.95) 0%, rgba(7, 21, 37, 0.86) 100%);
  box-shadow: 0 20px 44px -30px rgba(0, 0, 0, 0.92);
  backdrop-filter: saturate(140%) blur(20px);
  -webkit-backdrop-filter: saturate(140%) blur(20px);
}

.site-header::before {
  height: 3px;
  opacity: 0.88;
  background: linear-gradient(
    90deg,
    transparent 2%,
    rgba(95, 214, 197, 0.68) 20%,
    rgba(243, 181, 74, 0.95) 55%,
    rgba(243, 181, 74, 0.2) 82%,
    transparent 98%
  );
}

.header-inner {
  height: 72px;
  gap: 22px;
}

.main-nav {
  gap: 4px;
  padding: 4px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07),
    0 14px 28px -22px rgba(0, 0, 0, 0.8);
}

.nav-tab {
  height: 38px;
  padding: 0 18px;
  border-radius: 999px;
  color: var(--sb-sky-muted);
  font-weight: 650;
}

.nav-tab:hover:not(.active) {
  color: #fff7e8;
  background: rgba(255, 255, 255, 0.06);
}

.nav-tab.active {
  color: #1a1407;
  background: linear-gradient(135deg, #ffe5a8 0%, var(--sb-gold) 55%, #de9524 100%);
  box-shadow: var(--sb-shadow-gold);
}

.nav-tab.active .app-icon {
  color: #3a2808;
}

.site-header :deep(.brand) {
  color: var(--sb-sky-ink);
}

.site-header :deep(.brand-name) {
  color: var(--sb-sky-ink);
  font-size: 20px;
  letter-spacing: 0.01em;
}

.site-header :deep(.brand-sub) {
  color: rgba(247, 221, 159, 0.82);
  border-left-color: rgba(243, 181, 74, 0.56);
}

.site-header :deep(.brand:hover .brand-name) {
  color: var(--sb-gold);
}

.site-header :deep(.brand-mark) {
  filter: drop-shadow(0 3px 10px rgba(243, 181, 74, 0.34));
}

.site-header :deep(.help-trigger),
.site-header :deep(.share-trigger) {
  height: 38px;
  padding: 0 14px;
  border-color: rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  color: var(--sb-sky-ink);
  background: rgba(255, 255, 255, 0.065);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07);
  backdrop-filter: blur(10px);
}

.site-header :deep(.help-trigger:hover),
.site-header :deep(.share-trigger:hover) {
  color: #fff8e8;
  border-color: rgba(243, 181, 74, 0.48);
  background: rgba(255, 255, 255, 0.12);
  transform: translateY(-1px);
}

.site-header :deep(.user-trigger) {
  height: 40px;
  padding: 0 10px 0 5px;
  border-color: rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
}

.site-header :deep(.user-trigger:hover) {
  border-color: rgba(243, 181, 74, 0.42);
  background: rgba(255, 255, 255, 0.11);
}

.site-header :deep(.user-name) {
  color: var(--sb-sky-ink);
}

.site-header :deep(.user-chevron) {
  color: var(--sb-sky-faint);
}

.site-header :deep(.user-avatar) {
  box-shadow: 0 0 0 1px rgba(243, 181, 74, 0.46);
}

.site-header :deep(.login-entry .sb-btn) {
  height: 38px;
  padding: 0 18px;
  border-radius: 999px;
  font-weight: 700;
}

@media (max-width: 1020px) {
  .header-inner {
    gap: 12px;
  }
  .nav-tab {
    padding: 0 12px;
  }
}

/* 阅读进度：支持的浏览器在导航底部显示金青进度线 */
@supports (animation-timeline: scroll()) {
  .site-header::after {
    content: "";
    position: absolute;
    right: 0;
    bottom: -1px;
    left: 0;
    z-index: 3;
    height: 2px;
    background: linear-gradient(90deg, var(--sb-aurora), var(--sb-gold));
    box-shadow: 0 0 10px rgba(243, 181, 74, 0.5);
    transform: scaleX(0);
    transform-origin: 0 50%;
    pointer-events: none;
    animation-name: sb-header-progress;
    animation-timing-function: linear;
    animation-fill-mode: both;
    animation-timeline: scroll(root block);
  }
}

@keyframes sb-header-progress {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
</style>
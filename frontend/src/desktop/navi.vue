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
  border-bottom: 1px solid rgba(231, 234, 243, 0.9);
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: saturate(180%) blur(18px);
  -webkit-backdrop-filter: saturate(180%) blur(18px);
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
    rgba(43, 85, 230, 0.55) 24%,
    rgba(43, 85, 230, 0.2) 52%,
    rgba(242, 184, 75, 0.8) 78%,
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
  border-radius: 13px;
  background: #eef1f8;
}

.nav-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 15px;
  border: 0;
  border-radius: 10px;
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
  color: #ffffff;
  background: linear-gradient(180deg, #182a58 0%, var(--sb-navy) 100%);
  box-shadow: 0 1px 2px rgba(11, 22, 52, 0.25),
    0 6px 14px -6px rgba(11, 22, 52, 0.5);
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
</style>
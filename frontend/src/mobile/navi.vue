<template>
  <header class="m-header">
    <div class="m-header-inner">
      <BrandLogo compact />

      <div class="m-actions">
        <div
          class="platform-switch compact"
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
          class="m-help-btn"
          type="button"
          aria-label="使用帮助"
          title="使用帮助"
          @click="openHelp"
        >
          <AppIcon name="help" :size="17" />
        </button>

        <Menu v-if="isLogin" :active="active" />
        <button
          v-else
          class="sb-btn sb-btn-primary sb-btn-xs m-login-btn"
          type="button"
          @click="handleLogin"
        >
          登录
        </button>
      </div>
    </div>
  </header>
</template>

<script>
import bus from '@/lib/bus.js'
import BrandLogo from '@/components/BrandLogo.vue'
import Menu from '@/mobile/button/menu.vue'
import { getUserType, isLogin, goLogin } from '@/api/login'
import { siteConfig } from '@/config'

export default {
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
      isLogin: isLogin(),
      toggleCooldown: false,
      cooldownTimer: null,
    }
  },
  mounted() {
    this.fetchData()
    bus.on('afterUpdated', this.fetchData)
  },
  beforeUnmount() {
    bus.off('afterUpdated', this.fetchData)
    if (this.cooldownTimer) clearTimeout(this.cooldownTimer)
  },
  methods: {
    fetchData() {
      this.type = getUserType()
      this.isLogin = isLogin()
    },
    handleChangeType(target) {
      if (this.toggleCooldown || target === this.type) return
      this.toggleCooldown = true
      bus.emit('updateUser', target)
      this.cooldownTimer = setTimeout(() => {
        this.toggleCooldown = false
      }, 1400)
    },
    handleLogin() {
      goLogin(this.type)
    },
    openHelp() {
      bus.emit('openHelp')
    },
  },
  components: {
    BrandLogo,
    Menu,
  },
}
</script>

<style scoped>
.m-header {
  position: sticky;
  top: 0;
  z-index: 40;
  padding-top: env(safe-area-inset-top, 0px);
  border-bottom: 1px solid rgba(226, 219, 204, 0.96);
  background: linear-gradient(
    180deg,
    rgba(253, 251, 245, 0.995) 0%,
    rgba(250, 246, 238, 0.985) 100%
  );
  box-shadow: 0 8px 22px -22px rgba(20, 33, 58, 0.45);
  backdrop-filter: saturate(150%) blur(18px);
  -webkit-backdrop-filter: saturate(150%) blur(18px);
}

.m-header::before {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 2px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(31, 63, 110, 0.55) 24%,
    rgba(201, 155, 78, 0.78) 76%,
    transparent
  );
  pointer-events: none;
}

.m-header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  height: 60px;
  padding: 0 16px;
}

.m-actions {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
}

.m-login-btn {
  height: 36px;
  padding: 0 14px;
  font-size: 13.5px;
}

.m-help-btn {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid var(--sb-line);
  border-radius: 50%;
  background: linear-gradient(180deg, #fffdf8 0%, var(--sb-surface) 100%);
  color: var(--sb-muted);
  box-shadow: var(--sb-shadow-sm);
  transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.m-help-btn:active {
  color: var(--sb-ink);
  border-color: var(--sb-line-strong);
  background: #f2ede3;
}

@media (max-width: 380px) {
  .m-header-inner {
    gap: 6px;
    padding: 0 12px;
  }

  .m-actions {
    gap: 5px;
  }

  .m-login-btn {
    padding: 0 11px;
  }
}
</style>
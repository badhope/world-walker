<template>
  <div class="login-entry">
    <button class="sb-btn sb-btn-primary sb-btn-sm" type="button" @click="handleClick">
      {{ loginButton }}
    </button>

    <el-dialog
      v-model="dialogVisible"
      class="sb-dialog auth-dialog"
      width="420px"
      align-center
      append-to-body
      :show-close="false"
    >
      <template #header>
        <div class="dialog-head">
          <div class="auth-head">
            <BrandMark :size="36" class="auth-mark" />
            <div>
              <span class="dialog-kicker">星桥 · 入口</span>
              <h2 class="dialog-title">登录星桥</h2>
            </div>
          </div>
          <button
            class="dialog-close"
            type="button"
            aria-label="关闭登录弹窗"
            @click="dialogVisible = false"
          >
            <AppIcon name="x" :size="17" />
          </button>
        </div>
      </template>

      <div class="auth-body">
        <p class="auth-desc">
          选一个代码托管平台，点一下就能登录，不用另设账号密码。
        </p>

        <div class="auth-options">
          <button
            class="auth-option"
            :class="{ active: selectedType === 'GitHub' }"
            type="button"
            @click="selectedType = 'GitHub'"
          >
            <span class="auth-option-icon">
              <AppIcon name="github" :size="20" />
            </span>
            <span class="auth-option-text">
              <strong>GitHub</strong>
              <small>使用 GitHub 账号继续</small>
            </span>
            <span class="auth-radio" aria-hidden="true"></span>
          </button>

          <button
            v-if="giteeEnabled"
            class="auth-option"
            :class="{ active: selectedType === 'Gitee' }"
            type="button"
            @click="selectedType = 'Gitee'"
          >
            <span class="auth-option-icon">
              <img src="@/assets/images/giteeLogo.png" alt="" />
            </span>
            <span class="auth-option-text">
              <strong>Gitee</strong>
              <small>使用 Gitee 账号继续</small>
            </span>
            <span class="auth-radio" aria-hidden="true"></span>
          </button>
        </div>

        <button
          class="sb-btn sb-btn-primary sb-btn-lg sb-btn-block auth-submit"
          type="button"
          @click="handleDialogClick"
        >
          使用 {{ selectedType }} 登录
          <AppIcon name="arrow-up-right" :size="16" />
        </button>

        <p class="auth-note">
          登录即表示你已阅读并同意
          <button type="button" class="auth-policy-link" @click="openPolicy">
            《使用公约与免责声明》
          </button>
          ，仅使用公开仓库信息完成 Star / Fork。
        </p>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loginButton } from '@/assets/text.js'
import bus from '@/lib/bus.js'
import { goLogin, getUserType } from '@/api/login.js'
import { siteConfig } from '@/config'
import BrandMark from '@/components/BrandMark.vue'

export default {
  components: { BrandMark },
  data() {
    return {
      loginButton,
      giteeEnabled: siteConfig.giteeEnabled,
      dialogVisible: false,
      selectedType: getUserType(),
    }
  },
  methods: {
    handleClick() {
      this.selectedType = getUserType()
      this.dialogVisible = true
    },
    handleDialogClick() {
      goLogin(this.selectedType)
    },
    openPolicy() {
      this.dialogVisible = false
      this.$nextTick(() => bus.emit('openPolicy'))
    },
  },
}
</script>

<style scoped>
.auth-head {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.auth-mark {
  filter: drop-shadow(0 4px 8px rgba(16, 27, 49, 0.22));
}

.auth-desc {
  margin: 0 0 18px;
  color: var(--sb-muted);
  font-size: 13.5px;
  line-height: 1.7;
}

.auth-options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.auth-option {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 11px 12px;
  border: 1px solid var(--sb-line);
  border-radius: 14px;
  background: var(--sb-surface);
  text-align: left;
  transition: border-color 0.18s ease, background 0.18s ease,
    box-shadow 0.18s ease;
}

.auth-option:hover {
  border-color: var(--sb-line-strong);
  background: #fbf7ee;
}

.auth-option.active {
  border-color: var(--sb-primary);
  background: var(--sb-primary-soft);
  box-shadow: 0 0 0 3px rgba(31, 63, 110, 0.12);
}

.auth-option-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border: 1px solid var(--sb-line);
  border-radius: 11px;
  background: var(--sb-surface);
  color: var(--sb-ink);
  overflow: hidden;
}

.auth-option-icon img {
  width: 24px;
  height: 24px;
  object-fit: contain;
  border-radius: 50%;
}

.auth-option-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.auth-option-text strong {
  color: var(--sb-ink);
  font-size: 14px;
  font-weight: 700;
}

.auth-option-text small {
  color: var(--sb-muted);
  font-size: 12px;
}

.auth-radio {
  position: relative;
  width: 18px;
  height: 18px;
  margin-left: auto;
  flex-shrink: 0;
  border: 1.5px solid var(--sb-line-strong);
  border-radius: 50%;
  background: var(--sb-surface);
  transition: border-color 0.18s ease;
}

.auth-option.active .auth-radio {
  border-color: var(--sb-primary);
}

.auth-option.active .auth-radio::after {
  content: "";
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  background: var(--sb-primary);
}

.auth-submit {
  margin-top: 18px;
}

.auth-note {
  margin: 12px 0 0;
  color: var(--sb-faint);
  font-size: 11.5px;
  line-height: 1.6;
  text-align: center;
}

.auth-policy-link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--sb-primary);
  font-size: inherit;
  font-weight: 600;
  line-height: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}
</style>
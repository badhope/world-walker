<template>
  <section v-if="!isLogin" class="login-card">
    <div class="login-card-top">
      <div class="login-brand">
        <BrandMark :size="34" class="login-mark" />
        <span class="eyebrow login-eyebrow">OBSERVATORY · 夜间开放</span>
      </div>
      <span class="login-badge">星点成桥</span>
    </div>
    <h2>登录后，把仓库递到广场</h2>
    <p>用 {{ giteeEnabled ? 'GitHub 或 Gitee' : 'GitHub' }} 一键登录，不用另记密码。把公开仓库放上来，也顺手帮别人的项目点一颗星。</p>
    <div class="login-actions">
      <button
        class="sb-btn sb-btn-block login-btn login-btn-star"
        type="button"
        @click="handleClick('GitHub')"
      >
        <AppIcon name="github" :size="19" />
        使用 GitHub 登录
      </button>
      <button
        v-if="giteeEnabled"
        class="sb-btn sb-btn-block login-btn login-btn-glass"
        type="button"
        @click="handleClick('Gitee')"
      >
        <img src="@/assets/images/giteeLogo.png" alt="" />
        使用 Gitee 登录
      </button>
    </div>
    <p class="login-policy-note">
      登录即表示你已阅读并同意
      <button type="button" class="login-policy-link" @click="openPolicy">
        《使用公约与免责声明》
      </button>
      ，仅使用公开仓库信息完成 Star / Fork。
    </p>
  </section>
</template>

<script>
import bus from '@/lib/bus.js'
import BrandMark from '@/components/BrandMark.vue'
import { goLogin, getUserType, isLogin } from '@/api/login.js'
import { siteConfig } from '@/config'

export default {
  components: { BrandMark },
  data() {
    return {
      giteeEnabled: siteConfig.giteeEnabled,
      isLogin: isLogin(),
      type: getUserType(),
    }
  },
  mounted() {
    bus.on('afterUpdated', this.fetchData)
  },
  beforeUnmount() {
    bus.off('afterUpdated', this.fetchData)
  },
  methods: {
    fetchData() {
      this.type = getUserType()
      this.isLogin = isLogin()
    },
    handleClick(platform) {
      goLogin(platform || this.type)
    },
    openPolicy() {
      bus.emit('openPolicy')
    },
  },
}
</script>

<style scoped>
.login-card {
  position: relative;
  margin-bottom: 14px;
  padding: 20px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  background: radial-gradient(
      230px 170px at 92% 0%,
      rgba(73, 104, 143, 0.24),
      transparent 72%
    ),
    radial-gradient(
      220px 160px at 0% 100%,
      rgba(201, 155, 78, 0.13),
      transparent 70%
    ),
    linear-gradient(155deg, #1b2c48 0%, #101b31 58%, #0d1729 100%);
  box-shadow: 0 20px 38px -20px rgba(16, 27, 49, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.login-card::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image: radial-gradient(
      rgba(255, 255, 255, 0.55) 1px,
      transparent 1.4px
    ),
    radial-gradient(rgba(255, 255, 255, 0.4) 1px, transparent 1.4px);
  background-position: 12px 9px, 34px 27px;
  background-size: 58px 50px, 92px 78px;
  opacity: 0.13;
  -webkit-mask-image: linear-gradient(155deg, #000 0%, transparent 72%);
  mask-image: linear-gradient(155deg, #000 0%, transparent 72%);
  pointer-events: none;
}

.login-card > * {
  position: relative;
  z-index: 1;
}

.login-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 13px;
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.login-mark {
  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.24));
}

.login-eyebrow {
  margin-bottom: 0;
  color: var(--sb-gold-soft);
  font-size: 11px;
  letter-spacing: 0.13em;
}

.login-badge {
  flex-shrink: 0;
  padding: 5px 9px;
  border: 1px solid rgba(201, 155, 78, 0.3);
  border-radius: 999px;
  background: rgba(201, 155, 78, 0.1);
  color: var(--sb-gold-soft);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1;
}

.login-card h2 {
  margin: 0;
  color: #fbf7ee;
  font-family: var(--sb-font-serif-cn);
  font-size: 22px;
  font-weight: 600;
  letter-spacing: 0.015em;
  line-height: 1.4;
}

.login-card p {
  margin: 9px 0 17px;
  color: rgba(243, 236, 221, 0.78);
  font-size: 13.5px;
  line-height: 1.72;
}

.login-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.login-policy-note {
  margin: 10px 0 0 !important;
  color: rgba(243, 236, 221, 0.56) !important;
  font-size: 11.5px !important;
  line-height: 1.6 !important;
}

.login-policy-link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--sb-gold-soft);
  font-size: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}

.login-btn {
  height: 44px;
  border-radius: 12px;
  font-size: 14px;
}

.login-btn-star {
  color: #1a1d26;
  background: linear-gradient(180deg, #e3bd7c 0%, #c99b4e 100%);
  box-shadow: 0 1px 2px rgba(16, 27, 49, 0.25),
    0 10px 22px -10px rgba(201, 155, 78, 0.65),
    inset 0 1px 0 rgba(255, 255, 255, 0.4);
}

.login-btn-star:hover:not(:disabled) {
  background: linear-gradient(180deg, #e8c893 0%, #d3a85d 100%);
}

.login-btn-glass {
  border-color: rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #f7efe2;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.login-btn-glass:hover:not(:disabled) {
  border-color: rgba(255, 255, 255, 0.28);
  background: rgba(255, 255, 255, 0.1);
}

.login-btn img {
  width: 20px;
  height: 20px;
  object-fit: contain;
  border-radius: 50%;
}

/* ===== 子夜星图主题：星夜登录卡 ===== */
.login-card {
  border: 1px solid rgba(243, 181, 74, 0.32);
  border-radius: 20px;
  background:
    radial-gradient(260px 180px at 94% -4%, rgba(95, 214, 197, 0.24), transparent 70%),
    radial-gradient(240px 180px at -2% 106%, rgba(243, 181, 74, 0.28), transparent 68%),
    linear-gradient(150deg, #153a5d 0%, #0a2037 52%, #071528 100%);
  box-shadow: 0 28px 54px -24px rgba(0, 0, 0, 0.82),
    inset 0 1px 0 rgba(255, 255, 255, 0.12);
}

.login-card h2 {
  color: #fff6e4;
  font-size: 24px;
}

.login-card p {
  color: rgba(225, 235, 246, 0.8);
}

.login-btn {
  height: 46px;
  border-radius: 14px;
  font-weight: 700;
}

.login-btn-star {
  color: #1b1407;
  background: linear-gradient(135deg, #ffe7ad 0%, var(--sb-gold) 48%, #dd9424 100%);
  box-shadow: var(--sb-shadow-gold);
}

.login-btn-star:hover:not(:disabled) {
  background: linear-gradient(135deg, #fff0c8 0%, #f8c462 48%, #e7a436 100%);
  transform: translateY(-1px);
}

.login-btn-glass {
  border-color: rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.07);
  color: var(--sb-sky-ink);
}

.login-btn-glass:hover:not(:disabled) {
  border-color: rgba(243, 181, 74, 0.44);
  background: rgba(255, 255, 255, 0.12);
}

.login-badge {
  border-color: rgba(243, 181, 74, 0.36);
  background: rgba(243, 181, 74, 0.12);
  color: #ffe3a6;
}

.login-policy-link {
  color: #ffe1a1;
}
</style>
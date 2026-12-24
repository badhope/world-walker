<template>
  <section v-if="!isLogin" class="login-card">
    <div class="login-card-top">
      <div class="login-brand">
        <BrandMark :size="34" class="login-mark" />
        <span class="eyebrow login-eyebrow">JOIN STARBRIDGE</span>
      </div>
      <span class="login-badge">星点成桥</span>
    </div>
    <h2>登录后，开始互相点亮</h2>
    <p>使用 {{ giteeEnabled ? 'GitHub 或 Gitee' : 'GitHub' }} 账号一键登录。发布仓库完全免费；为别人点亮 Star，对方帮过你时也会收到回赞提醒。</p>
    <div class="login-actions">
      <button
        class="sb-btn sb-btn-block login-btn login-btn-star"
        type="button"
        @click="handleClick('GitHub')"
      >
        <img src="@/assets/images/githubLogo.webp" alt="" />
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
  border-radius: 22px;
  background: radial-gradient(
      230px 170px at 92% 0%,
      rgba(74, 118, 255, 0.35),
      transparent 72%
    ),
    radial-gradient(
      220px 160px at 0% 100%,
      rgba(242, 184, 75, 0.13),
      transparent 70%
    ),
    linear-gradient(155deg, #152b60 0%, #0b1634 58%, #09122b 100%);
  box-shadow: 0 20px 38px -20px rgba(8, 18, 46, 0.55),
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
  color: var(--sb-gold);
}

.login-badge {
  flex-shrink: 0;
  padding: 4px 8px;
  border: 1px solid rgba(242, 184, 75, 0.28);
  border-radius: 999px;
  background: rgba(242, 184, 75, 0.1);
  color: var(--sb-gold-soft);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1;
}

.login-card h2 {
  margin: 0;
  color: #f8faff;
  font-size: 21px;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.35;
}

.login-card p {
  margin: 8px 0 16px;
  color: rgba(221, 230, 255, 0.72);
  font-size: 13px;
  line-height: 1.7;
}

.login-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.login-btn {
  height: 44px;
  border-radius: 12px;
  font-size: 14px;
}

.login-btn-star {
  color: #1a223b;
  background: linear-gradient(180deg, #ffd47d 0%, #f2b84b 100%);
  box-shadow: 0 1px 2px rgba(11, 22, 52, 0.25),
    0 10px 22px -10px rgba(242, 184, 75, 0.65),
    inset 0 1px 0 rgba(255, 255, 255, 0.4);
}

.login-btn-star:hover:not(:disabled) {
  background: linear-gradient(180deg, #ffe19c 0%, #f6c35e 100%);
}

.login-btn-glass {
  border-color: rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #f0f4ff;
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
</style>
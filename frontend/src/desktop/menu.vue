<template>
  <section class="side-card publish-card">
    <svg class="publish-orbit" viewBox="0 0 300 220" fill="none" aria-hidden="true">
      <path
        d="M-30 190C40 110 106 74 158 70c58-4 108 26 166 96"
        stroke="#c99b4e"
        stroke-opacity="0.22"
        stroke-width="1.2"
      />
      <path
        d="M6 192c58-58 112-84 162-86 50-2 98 24 142 78"
        stroke="#dfc08a"
        stroke-opacity="0.18"
        stroke-width="1"
        stroke-dasharray="1 6"
        stroke-linecap="round"
      />
      <circle cx="158" cy="54" r="2" fill="#ead2a4" fill-opacity="0.7" />
      <circle cx="92" cy="105" r="1.5" fill="#dfc08a" fill-opacity="0.55" />
      <circle cx="230" cy="96" r="1.5" fill="#dfc08a" fill-opacity="0.45" />
      <circle cx="262" cy="154" r="1.3" fill="#ead2a4" fill-opacity="0.55" />
    </svg>
    <div class="publish-kicker">
      <span>星图手记 · 递出项目</span>
      <span class="publish-icon"><AppIcon name="star-filled" :size="16" /></span>
    </div>
    <h2>把你正在做的项目，<br />递给懂它的人。</h2>
    <p class="publish-desc">
      发布一个公开仓库，让社区成员点亮 Star，也为你换来真实的关注。
    </p>

    <template v-if="logined">
      <div class="publish-free">
        <AppIcon name="star-filled" :size="14" />
        <span>免费发布 · 有来有往</span>
      </div>
      <Public />
    </template>

    <template v-else>
      <button
        class="sb-btn sb-btn-primary sb-btn-lg sb-btn-block publish-login"
        type="button"
        @click="login"
      >
        <AppIcon name="github" :size="17" />
        使用 {{ type }} 登录
      </button>
      <p class="publish-hint">登录后即可免费发布仓库，帮别人点亮 Star，也会收到回赞提醒</p>
    </template>

    <div class="how-list">
      <div class="how-item">
        <span class="how-num">01</span>
        <span>发布公开仓库，完全免费</span>
      </div>
      <div class="how-item">
        <span class="how-num">02</span>
        <span>帮别人的仓库点亮 Star</span>
      </div>
      <div class="how-item">
        <span class="how-num">03</span>
        <span>帮过你的人，会出现在回赞提醒</span>
      </div>
      <div class="how-item">
        <span class="how-num">04</span>
        <span>一键回 Star，互相点亮项目</span>
      </div>
    </div>
  </section>
</template>

<script>
import bus from '@/lib/bus.js'
import Public from '@/desktop/button/public.vue'
import { getUserType, isLogin, goLogin } from '@/api/login.js'

export default {
  components: { Public },
  data() {
    return {
      logined: isLogin(),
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
      this.logined = isLogin()
      this.type = getUserType()
    },
    login() {
      goLogin(this.type)
    },
  },
}
</script>

<style scoped>
.publish-card {
  position: relative;
  padding: 22px;
  overflow: hidden;
  border-color: rgba(255, 255, 255, 0.1);
  background: radial-gradient(
      230px 170px at 90% 0%,
      rgba(73, 104, 143, 0.34),
      transparent 72%
    ),
    radial-gradient(
      250px 190px at 0% 104%,
      rgba(201, 155, 78, 0.13),
      transparent 70%
    ),
    linear-gradient(155deg, #1b2c48 0%, #101b31 58%, #0d1729 100%);
  box-shadow: 0 22px 44px -22px rgba(16, 27, 49, 0.62),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
  color: #ffffff;
}

.publish-card::after {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 2px;
  background: linear-gradient(
    90deg,
    rgba(201, 155, 78, 0.86) 0%,
    rgba(223, 192, 138, 0.42) 46%,
    rgba(31, 63, 110, 0.3) 100%
  );
  opacity: 0.9;
  pointer-events: none;
}

.publish-card::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image: radial-gradient(
      rgba(255, 255, 255, 0.55) 1px,
      transparent 1.4px
    ),
    radial-gradient(rgba(255, 255, 255, 0.4) 1px, transparent 1.4px);
  background-position: 14px 10px, 37px 29px;
  background-size: 62px 54px, 96px 82px;
  opacity: 0.13;
  -webkit-mask-image: linear-gradient(155deg, #000 0%, transparent 72%);
  mask-image: linear-gradient(155deg, #000 0%, transparent 72%);
  pointer-events: none;
}

.publish-orbit {
  position: absolute;
  top: 34px;
  right: -36px;
  width: 300px;
  height: 220px;
  pointer-events: none;
}

.publish-card > :not(.publish-orbit) {
  position: relative;
  z-index: 1;
}

.publish-kicker {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 13px;
  color: var(--sb-gold);
  font-family: var(--sb-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.publish-icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.08);
  color: var(--sb-gold);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.publish-card h2 {
  margin: 0;
  color: #fbf7ee;
  font-family: var(--sb-font-serif-cn);
  font-size: 21px;
  font-weight: 600;
  letter-spacing: 0.015em;
  line-height: 1.52;
  text-wrap: balance;
}

.publish-desc {
  margin: 9px 0 16px;
  color: rgba(243, 236, 221, 0.76);
  font-size: 13.5px;
  line-height: 1.72;
}

.publish-free {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 11px;
  padding: 7px 11px;
  border: 1px solid rgba(201, 155, 78, 0.26);
  border-radius: 999px;
  background: rgba(201, 155, 78, 0.1);
  color: #f4ddb2;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.2;
}

.publish-free .app-icon {
  color: var(--sb-gold);
}

.publish-login {
  margin-top: 2px;
}

.publish-card .publish-login,
.publish-card :deep(.public-button) {
  color: #1a1d26;
  background: linear-gradient(180deg, #e3bd7c 0%, #c99b4e 100%);
  box-shadow: 0 1px 2px rgba(16, 27, 49, 0.25),
    0 10px 22px -10px rgba(201, 155, 78, 0.65),
    inset 0 1px 0 rgba(255, 255, 255, 0.4);
}

.publish-card .publish-login:hover:not(:disabled),
.publish-card :deep(.public-button:hover:not(:disabled)) {
  background: linear-gradient(180deg, #e8c893 0%, #d3a85d 100%);
}

.publish-hint {
  margin: 10px 0 0;
  color: rgba(243, 236, 221, 0.66);
  font-size: 12px;
  line-height: 1.55;
  text-align: center;
}

.how-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.how-item {
  display: flex;
  align-items: center;
  gap: 10px;
  color: rgba(247, 241, 230, 0.82);
  font-size: 13px;
  line-height: 1.45;
}

.how-num {
  color: var(--sb-gold);
  font-family: var(--sb-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
}
</style>
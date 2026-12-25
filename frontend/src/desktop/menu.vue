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

/* ===== 子夜星图主题：星夜发布卡 ===== */
.publish-card {
  border: 1px solid rgba(243, 181, 74, 0.34);
  border-radius: 22px;
  background:
    radial-gradient(260px 190px at 98% -8%, rgba(95, 214, 197, 0.3), transparent 68%),
    radial-gradient(260px 220px at -8% 110%, rgba(243, 181, 74, 0.28), transparent 70%),
    radial-gradient(260px 210px at 72% 28%, rgba(93, 146, 223, 0.2), transparent 72%),
    linear-gradient(155deg, #133a5c 0%, #0a2038 48%, #07182b 100%);
  box-shadow:
    0 30px 60px -26px rgba(0, 0, 0, 0.82),
    0 14px 28px -18px rgba(243, 181, 74, 0.32),
    inset 0 1px 0 rgba(255, 255, 255, 0.14);
}

.publish-card::after {
  height: 3px;
  opacity: 1;
  background: linear-gradient(
    90deg,
    var(--sb-aurora) 0%,
    var(--sb-gold) 48%,
    rgba(243, 181, 74, 0.08) 100%
  );
}

.publish-orbit {
  top: 12px;
  right: -28px;
  width: 320px;
  height: 238px;
  opacity: 0.96;
  filter: drop-shadow(0 0 10px rgba(243, 181, 74, 0.14));
}

.publish-kicker {
  color: var(--sb-gold);
}

.publish-icon {
  border-color: rgba(243, 181, 74, 0.34);
  border-radius: 50%;
  background: rgba(243, 181, 74, 0.12);
  color: #ffd47d;
  box-shadow: 0 0 20px rgba(243, 181, 74, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.14);
}

.publish-card h2 {
  color: #fff6e4;
  font-size: 23px;
  line-height: 1.46;
  text-shadow: 0 10px 24px rgba(0, 0, 0, 0.36);
}

.publish-desc {
  color: rgba(228, 238, 248, 0.8);
}

.publish-free {
  border-color: rgba(243, 181, 74, 0.36);
  background: linear-gradient(135deg, rgba(243, 181, 74, 0.16), rgba(243, 181, 74, 0.06));
  color: #ffe2a6;
}

.publish-card .publish-login,
.publish-card :deep(.public-button) {
  color: #1b1407;
  border-radius: 13px;
  background: linear-gradient(135deg, #ffe7ad 0%, var(--sb-gold) 48%, #dd9424 100%);
  box-shadow: var(--sb-shadow-gold), 0 14px 30px -12px rgba(243, 181, 74, 0.66);
  font-weight: 750;
}

.publish-card .publish-login:hover:not(:disabled),
.publish-card :deep(.public-button:hover:not(:disabled)) {
  background: linear-gradient(135deg, #fff0c8 0%, #f8c462 48%, #e7a436 100%);
  transform: translateY(-2px);
  box-shadow: 0 1px 0 rgba(255, 247, 220, 0.7) inset,
    0 16px 34px -12px rgba(243, 181, 74, 0.82);
}

.publish-hint {
  color: rgba(205, 223, 241, 0.68);
}

.how-list {
  border-top-color: rgba(255, 255, 255, 0.14);
}

.how-item {
  color: rgba(235, 243, 252, 0.86);
}

@media (prefers-reduced-motion: no-preference) {
  .publish-orbit {
    animation: sb-publish-float 9s ease-in-out infinite alternate;
  }
  .publish-icon {
    animation: sb-publish-pulse 4.8s ease-in-out infinite;
  }
}

@keyframes sb-publish-float {
  from { transform: translateY(0) rotate(-1deg); }
  to { transform: translateY(7px) rotate(1.2deg); }
}

@keyframes sb-publish-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(243, 181, 74, 0.0), inset 0 1px 0 rgba(255, 255, 255, 0.14); }
  50% { box-shadow: 0 0 22px 2px rgba(243, 181, 74, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.18); }
}

@media (prefers-reduced-motion: reduce) {
  .publish-orbit,
  .publish-icon {
    animation: none !important;
  }
}
</style>
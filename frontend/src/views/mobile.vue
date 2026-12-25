<template>
  <div class="mobile-shell" :class="{ 'is-guest': !isLoggedIn }">
    <Navi :active="myrepo ? 'myrepo' : 'repo'" />

    <main class="mobile-main">
      <section class="m-head">
        <svg class="m-head-orbit" viewBox="0 0 320 190" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="m-chart-line" x1="150" y1="160" x2="320" y2="90" gradientUnits="userSpaceOnUse">
              <stop stop-color="#5fd6c5" stop-opacity="0" />
              <stop offset="0.45" stop-color="#5fd6c5" stop-opacity="0.46" />
              <stop offset="1" stop-color="#f3b54a" stop-opacity="0.8" />
            </linearGradient>
          </defs>
          <circle cx="258" cy="58" r="42" stroke="#f3b54a" stroke-opacity="0.34" stroke-width="1" />
          <circle cx="258" cy="58" r="70" stroke="#9bc6e8" stroke-opacity="0.22" stroke-width="1" stroke-dasharray="1 6" stroke-linecap="round" />
          <path d="M154 157c44-42 98-66 158-60" stroke="url(#m-chart-line)" stroke-width="1.5" />
          <path d="M154 157 214 92l92-12 19 58" stroke="#9bc6e8" stroke-opacity="0.2" stroke-width="1" />
          <circle cx="214" cy="92" r="2.4" fill="#fff0c5" />
          <circle cx="306" cy="80" r="2" fill="#f3b54a" />
          <circle cx="258" cy="58" r="4.5" fill="#fff0c5" />
          <circle cx="258" cy="58" r="12" stroke="#f3b54a" stroke-opacity="0.55" />
          <path d="M258 45l2.8 8 8 2.8-8 2.8-2.8 8-2.8-8-8-2.8 8-2.8 2.8-8Z" fill="#fff3cf" />
          <path d="M302 126l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8 1.8-5Z" fill="#f3b54a" fill-opacity="0.82" />
        </svg>
        <div class="eyebrow">
          <span class="eyebrow-dot"></span>
          {{ myrepo ? 'MY REPOSITORIES' : 'EXPLORE PROJECTS' }}
        </div>
        <h1>{{ myrepo ? '我的仓库' : '项目广场' }}</h1>
        <p>
          {{
            myrepo
              ? '把仓库放在这里，也看看谁替你点亮过。'
              : '同一作者的项目放在一起。帮别人的仓库点一颗星，也把自己的递出来。'
          }}
        </p>
        <div v-if="!cardLoading && !cardError" class="m-meta">
          <span class="m-pill">
            <strong>{{ cardCount }}</strong>
            {{ myrepo ? '个已发布仓库' : query ? '个匹配仓库' : '个互助仓库' }}
          </span>
          <span class="m-pill">
            <span class="platform-dot" :class="type.toLowerCase()"></span>
            {{ type }} 频道
          </span>
        </div>
      </section>

      <PlazaTools
        v-if="!myrepo"
        :query="query"
        :sort="sort"
        @search="handleSearch"
        @sort-change="handleSortChange"
      />

      <SharedSpotlight
        v-if="sharedLoading || sharedCard || sharedError"
        :card="sharedCard"
        :loading="sharedLoading"
        :error="sharedError"
        :is-owner="sharedOwner"
        @dismiss="dismissShared"
      >
        <template #actions>
          <template v-if="sharedCard">
            <span v-if="sharedOwner" class="shared-owner-chip">这是你发布的仓库</span>
            <Star
              v-else-if="sharedLoggedIn"
              :card="sharedCard"
              :cooldown="starCooldown"
              @star="handleStar"
            />
            <button
              v-else
              class="sb-btn sb-btn-primary sb-btn-sm"
              type="button"
              @click="loginShared"
            >
              <AppIcon name="github" :size="16" />
              登录 {{ sharedCard.type || 'GitHub' }} 帮点 Star
            </button>
            <Fork
              v-if="!sharedOwner && sharedLoggedIn"
              :card="sharedCard"
              :cooldown="forkCooldown"
              @fork="handleFork"
            />
            <button
              class="sb-btn sb-btn-ghost sb-btn-sm shared-detail-btn"
              type="button"
              @click="openDetail(sharedCard)"
            >
              项目详情
              <AppIcon name="chevron-right" :size="13" />
            </button>
            <ShareButton :card="sharedCard" label="分享" />
          </template>
        </template>
      </SharedSpotlight>

      <MyOverview
        v-if="myrepo && mySummary"
        :summary="mySummary"
        @browse="handleRepo(false)"
      />

      <section
        v-if="!myrepo && !isLoggedIn"
        class="m-guest-cta"
        aria-label="登录提示"
      >
        <div class="m-guest-copy">
          <strong>登录后，就能帮喜欢的项目点亮</strong>
          <span>免费发布仓库 · 收到回赞提醒</span>
        </div>
        <button
          class="sb-btn sb-btn-sm m-guest-btn"
          type="button"
          @click="loginNow"
        >
          登录
        </button>
      </section>

      <GuideBanner v-if="!myrepo" @open="openHelp" />
      <ReturnFavorites />

      <Card
        :total-page="handleTotalPage()"
        :data="cardData"
        :groups="cardGroups"
        :myrepo="myrepo"
        :type="type"
        :loading="cardLoading"
        :error="cardError"
        :query="query"
        @retry="updateCard({})"
        @clear-search="clearSearch"
        @open-detail="openDetail"
      >
        <template #scope="scope">
          <template v-if="myrepo">
            <Edit :card="scope.data" />
            <Delete :card="scope.data" />
            <a
              class="sb-btn sb-btn-ghost sb-btn-sm repo-open-btn"
              :href="scope.data.title"
              target="_blank"
              rel="noopener noreferrer"
            >
              <AppIcon name="arrow-up-right" :size="15" />
              查看仓库
            </a>
            <ShareButton :card="scope.data" label="分享" />
          </template>
          <template v-else-if="scope.group && scope.group.isOwner">
            <button
              class="sb-btn sb-btn-ghost sb-btn-sm own-disabled-btn"
              type="button"
              disabled
              title="自己的项目不能自己帮点 Star，分享给朋友来帮点"
            >
              <AppIcon name="star-filled" :size="15" />
              帮点 Star
            </button>
            <button
              class="sb-btn sb-btn-ghost sb-btn-sm own-disabled-btn"
              type="button"
              disabled
              title="自己的项目不能自己 Fork，分享给朋友来 Fork"
            >
              <AppIcon name="fork" :size="15" />
              Fork 仓库
            </button>
            <a
              class="sb-btn sb-btn-ghost sb-btn-sm repo-open-btn"
              :href="scope.data.title"
              target="_blank"
              rel="noopener noreferrer"
            >
              <AppIcon name="arrow-up-right" :size="15" />
              查看仓库
            </a>
            <ShareButton :card="scope.data" label="分享给朋友" />
          </template>
          <template v-else>
            <Star
              :card="scope.data"
              :cooldown="starCooldown"
              @star="handleStar"
            />
            <Fork
              :card="scope.data"
              :cooldown="forkCooldown"
              @fork="handleFork"
            />
            <a
              class="sb-btn sb-btn-ghost sb-btn-sm repo-open-btn"
              :href="scope.data.title"
              target="_blank"
              rel="noopener noreferrer"
            >
              <AppIcon name="arrow-up-right" :size="15" />
              查看仓库
            </a>
            <ShareButton :card="scope.data" label="分享" />
          </template>
        </template>
      </Card>

      <Login v-if="!myrepo" />
    </main>

    <Footer />
    <Public />
    <HelpGuide ref="helpGuide" />
    <ProjectDetailDialog ref="projectDetail" variant="mobile" />
    <ReturnNotifier />
    <PolicyDialog />
  </div>
</template>

<script>
import bus from '@/lib/bus.js'
import Navi from '@/mobile/navi.vue'
import Card from '@/mobile/card.vue'
import Star from '@/mobile/button/star.vue'
import Fork from '@/mobile/button/fork.vue'
import Delete from '@/mobile/button/delete.vue'
import Edit from '@/mobile/button/edit.vue'
import Footer from '@/mobile/footer.vue'
import Login from '@/mobile/login.vue'
import ReturnFavorites from '@/mobile/return_favorites.vue'
import Public from '@/mobile/button/public.vue'
import ShareButton from '@/components/ShareButton.vue'
import SharedSpotlight from '@/components/SharedSpotlight.vue'
import GuideBanner from '@/components/GuideBanner.vue'
import HelpGuide from '@/components/HelpGuide.vue'
import PlazaTools from '@/components/PlazaTools.vue'
import MyOverview from '@/components/MyOverview.vue'
import ProjectDetailDialog from '@/components/ProjectDetailDialog.vue'
import ReturnNotifier from '@/components/ReturnNotifier.vue'
import PolicyDialog from '@/components/PolicyDialog.vue'
import { getGroupedCard, getCard, fetchUserInfo } from '@/api/api'
import { getUserType, isLogin, goLogin } from '@/api/login'
import { sharedLandingMixin } from '@/lib/shared_landing.js'

export default {
  mixins: [sharedLandingMixin],
  data() {
    return {
      type: getUserType(),
      myrepo: false,
      page: 1,
      query: '',
      sort: 'active',
      cardRequestSeq: 0,
      cardCount: 0,
      pageCount: 0,
      mySummary: null,
      cardData: [],
      cardGroups: [],
      cardLoading: true,
      cardError: '',
      starCooldown: false,
      forkCooldown: false,
      isLoggedIn: isLogin(),
    }
  },
  mounted() {
    if (isLogin()) {
      fetchUserInfo(this.type).then(() => {
        bus.emit('afterUpdated')
      })
    }

    this.updateCard({})

    bus.on('updateCard', this.updateCard)
    bus.on('updateUser', this.updateUser)
    bus.on('cardStarChanged', this.handleCardStarChanged)
    bus.on('cardForkChanged', this.handleCardForkChanged)
    bus.on('openHelp', this.openHelp)
    bus.on('afterUpdated', this.syncLoginState)
  },
  beforeUnmount() {
    bus.off('updateCard', this.updateCard)
    bus.off('updateUser', this.updateUser)
    bus.off('cardStarChanged', this.handleCardStarChanged)
    bus.off('cardForkChanged', this.handleCardForkChanged)
    bus.off('openHelp', this.openHelp)
    bus.off('afterUpdated', this.syncLoginState)
  },
  methods: {
    openHelp() {
      this.$refs.helpGuide?.open()
    },
    openDetail(item) {
      if (!item || item.id == null) return
      this.$refs.projectDetail?.open(item.id, item.type || this.type)
    },
    handleCardStarChanged(info = {}) {
      this.patchSharedCard(info)
      const card = this.cardData.find((item) => item.id === info.cardId)
      if (!card) return
      if (info.starCount != undefined) card.starCount = info.starCount
      if (info.starred) card.starred = true
    },
    handleCardForkChanged(info = {}) {
      this.patchSharedCard(info)
      const card = this.cardData.find((item) => item.id === info.cardId)
      if (!card) return
      if (info.forkCount != undefined) card.forkCount = info.forkCount
      if (info.forked) card.forked = true
      if (info.starCount != undefined) card.starCount = info.starCount
      if (info.starred) card.starred = true
    },
    async updateCard(info = {}) {
      this.cardLoading = true
      this.type =
        info.type != '' && info.type != null && info.type != undefined
          ? info.type
          : this.type
      this.page =
        info.page != undefined && info.page != null && info.page != 0
          ? info.page
          : 1
      this.myrepo =
        info.myrepo != undefined && info.myrepo != null
          ? info.myrepo
          : this.myrepo
      if (info.q !== undefined && info.q !== null) {
        this.query = String(info.q).trim().slice(0, 60)
      }
      if (info.sort !== undefined && info.sort !== null) {
        this.sort = info.sort
      }
      const seq = ++this.cardRequestSeq
      if (this.myrepo) {
        const nowData = await getCard(this.type, (this.page - 1) * 10, true)
        if (seq !== this.cardRequestSeq) return
        this.cardCount = nowData.count
        this.pageCount = Math.ceil(nowData.count / 10)
        this.mySummary = nowData.summary || null
        this.cardData = nowData.data
        this.cardGroups = []
        this.cardError = nowData.error || ''
      } else {
        const nowData = await getGroupedCard(this.type, this.page, {
          q: this.query,
          sort: this.sort,
        })
        if (seq !== this.cardRequestSeq) return
        this.cardCount = nowData.count
        this.pageCount = nowData.pageCount || 0
        this.mySummary = null
        this.cardGroups = nowData.data || []
        this.cardData = this.cardGroups.flatMap((group) => group.cards || [])
        this.cardError = nowData.error || ''
      }
      this.cardLoading = false
      document.documentElement.scrollTop = 0
    },
    handleSearch(query) {
      const next = String(query || '').trim().slice(0, 60)
      this.query = next
      bus.emit('updateCard', { q: next, page: 1 })
    },
    handleSortChange(sort) {
      this.sort = sort
      bus.emit('updateCard', { sort, page: 1 })
    },
    clearSearch() {
      this.query = ''
      bus.emit('updateCard', { q: '', page: 1 })
    },
        async updateUser(type = getUserType()) {
      if (type != this.type) {
        this.type = type
        await this.updateCard({ type, myrepo: false })
      }

      fetchUserInfo(type).then(() => {
        bus.emit('afterUpdated')
      })
    },
    async handleRepo(myrepo) {
      if (this.myrepo === myrepo) return
      this.myrepo = myrepo
      await this.updateCard({ myrepo })
    },
    syncLoginState() {
      this.isLoggedIn = isLogin()
      this.type = getUserType()
    },
    loginNow() {
      goLogin(this.type || 'GitHub')
    },
    handleStar() {
      this.starCooldown = true
      setTimeout(() => {
        this.starCooldown = false
      }, 2000)
    },
    handleFork() {
      this.forkCooldown = true
      setTimeout(() => {
        this.forkCooldown = false
      }, 2000)
    },
    handleTotalPage() {
      return this.pageCount
    },
  },
  components: {
    Navi,
    Card,
    Star,
    Fork,
    Edit,
    Delete,
    Footer,
    Login,
    ReturnFavorites,
    Public,
    ShareButton,
    SharedSpotlight,
    GuideBanner,
    HelpGuide,
    PlazaTools,
    MyOverview,
    ProjectDetailDialog,
    ReturnNotifier,
    PolicyDialog,
  },
}
</script>

<style scoped>
.mobile-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  padding-right: env(safe-area-inset-right, 0px);
  padding-left: env(safe-area-inset-left, 0px);
  background: radial-gradient(
      480px 240px at 22% -110px,
      rgba(31, 63, 110, 0.11),
      transparent 70%
    ),
    radial-gradient(
      280px 180px at 96% -60px,
      rgba(185, 121, 30, 0.09),
      transparent 72%
    ),
    transparent;
}

.mobile-main {
  flex: 1;
  padding: 22px 16px 132px;
}

.mobile-shell.is-guest .mobile-main {
  padding-bottom: 36px;
}

.mobile-shell.is-guest :deep(.m-footer) {
  padding-bottom: calc(28px + env(safe-area-inset-bottom, 0px));
}

.m-head {
  position: relative;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--sb-line);
}

.m-head::after {
  content: "";
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 42px;
  height: 2px;
  background: var(--sb-star);
  opacity: 0.78;
}

.m-head h1 {
  margin: 0;
  color: var(--sb-ink);
  font-family: var(--sb-font-serif-cn);
  font-size: 30px;
  font-weight: 600;
  letter-spacing: 0.03em;
  line-height: 1.22;
}

.m-head p {
  margin: 8px 0 0;
  color: var(--sb-muted);
  font-size: 14px;
  line-height: 1.68;
}

.m-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  margin-top: 12px;
}

.m-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 29px;
  padding: 0 10px;
  border: 1px solid var(--sb-line);
  border-radius: 7px;
  background: rgba(253, 251, 245, 0.88);
  color: var(--sb-muted);
  font-size: 12px;
  white-space: nowrap;
}

.m-pill strong {
  color: var(--sb-ink);
  font-weight: 700;
}

.platform-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--sb-navy);
}

.platform-dot.gitee {
  background: #b23a33;
}

.mobile-main :deep(.login-card) {
  margin: 16px 0 14px;
}

.m-guest-cta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
  padding: 12px 12px 12px 14px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  background: radial-gradient(
      190px 100px at 96% 0%,
      rgba(201, 155, 78, 0.2),
      transparent 72%
    ),
    linear-gradient(140deg, #101b31 0%, #213858 100%);
  box-shadow: 0 12px 24px -16px rgba(16, 27, 49, 0.5);
}

.m-guest-copy {
  min-width: 0;
}

.m-guest-copy strong {
  display: block;
  color: #fbf7ee;
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.42;
}

.m-guest-copy span {
  display: block;
  margin-top: 3px;
  color: rgba(243, 236, 221, 0.76);
  font-size: 12px;
  line-height: 1.48;
}

.m-guest-btn {
  flex-shrink: 0;
  height: 36px;
  padding: 0 14px;
  border-color: transparent;
  background: linear-gradient(180deg, #e3bd7c 0%, #c99b4e 100%);
  color: #1a1d26;
  font-size: 13px;
  font-weight: 700;
  box-shadow: 0 6px 14px -8px rgba(201, 155, 78, 0.75);
}

.repo-open-btn.sb-btn-ghost {
  height: 40px;
  border-color: rgba(31, 63, 110, 0.24);
  color: var(--sb-primary-ink);
  text-decoration: none;
}

.repo-open-btn.sb-btn-ghost:hover:not(:disabled),
.repo-open-btn.sb-btn-ghost:active:not(:disabled) {
  border-color: rgba(31, 63, 110, 0.42);
  background: var(--sb-primary-soft);
  color: var(--sb-primary-ink);
}

.own-disabled-btn.sb-btn-ghost:disabled {
  border-color: var(--sb-line);
  background: var(--sb-surface-muted);
  box-shadow: none;
  opacity: 0.62;
  cursor: not-allowed;
}

/* ===== 子夜星图主题：手机端深靛夜空与暖纸卡片 ===== */
.mobile-shell {
  position: relative;
  isolation: isolate;
  overflow-x: clip;
  color: var(--sb-sky-ink);
  background:
    radial-gradient(430px 280px at 92% -6%, rgba(95, 214, 197, 0.18), transparent 68%),
    radial-gradient(340px 250px at 4% 10%, rgba(243, 181, 74, 0.15), transparent 72%),
    linear-gradient(180deg, #081827 0%, #061320 48%, #040e19 100%);
}

.mobile-shell::before {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -2;
  pointer-events: none;
  background-image:
    radial-gradient(1.3px 1.3px at 12% 15%, rgba(255, 244, 214, 0.78) 50%, transparent 52%),
    radial-gradient(1px 1px at 30% 30%, rgba(188, 224, 255, 0.52) 50%, transparent 52%),
    radial-gradient(1.5px 1.5px at 72% 12%, rgba(255, 225, 161, 0.82) 50%, transparent 52%),
    radial-gradient(1px 1px at 88% 34%, rgba(188, 224, 255, 0.46) 50%, transparent 52%),
    radial-gradient(1.2px 1.2px at 56% 52%, rgba(255, 244, 214, 0.38) 50%, transparent 52%),
    radial-gradient(1px 1px at 18% 68%, rgba(255, 225, 161, 0.42) 50%, transparent 52%),
    radial-gradient(1.3px 1.3px at 78% 78%, rgba(95, 214, 197, 0.38) 50%, transparent 52%);
  background-size: 390px 420px;
  opacity: 0.8;
  animation: sb-m-sky-twinkle 8.5s ease-in-out infinite alternate,
    sb-m-sky-drift 64s linear infinite;
}

@keyframes sb-m-sky-drift {
  from { background-position: 0 0; }
  to { background-position: 390px 420px; }
}

.mobile-shell::after {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: radial-gradient(260px 200px at 80% 8%, rgba(95, 214, 197, 0.08), transparent 72%);
}

@keyframes sb-m-sky-twinkle {
  from { opacity: 0.58; }
  to { opacity: 0.95; }
}

.mobile-main {
  padding-top: 24px;
}

.m-head {
  margin-bottom: 18px;
  padding: 12px 0 20px;
  border-bottom-color: rgba(243, 181, 74, 0.22);
}

.m-head::before {
  content: "";
  position: absolute;
  top: -84px;
  right: -96px;
  width: 300px;
  height: 240px;
  pointer-events: none;
  background:
    radial-gradient(circle at 72% 30%, rgba(255, 245, 216, 0.95) 0 1.8px, transparent 3px),
    radial-gradient(circle at 88% 48%, rgba(243, 181, 74, 0.86) 0 1.4px, transparent 2.6px),
    radial-gradient(circle at 63% 58%, rgba(95, 214, 197, 0.72) 0 1.4px, transparent 2.6px),
    radial-gradient(circle at 80% 72%, rgba(255, 245, 216, 0.62) 0 1.1px, transparent 2.2px),
    radial-gradient(circle at 77% 36%, rgba(243, 181, 74, 0.34) 0 22px, transparent 30px),
    radial-gradient(closest-side, rgba(243, 181, 74, 0.18), rgba(95, 214, 197, 0.08) 48%, transparent 76%);
}

.m-head::after {
  width: 68px;
  height: 3px;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--sb-aurora), var(--sb-gold));
  box-shadow: 0 0 14px rgba(243, 181, 74, 0.6);
  opacity: 1;
}

.m-head .eyebrow {
  margin-bottom: 10px;
  font-size: 10.5px;
}

.m-head h1 {
  color: var(--sb-sky-ink);
  font-size: 40px;
  line-height: 1.12;
  text-shadow: 0 12px 28px rgba(0, 0, 0, 0.42);
}

.m-head p {
  margin-top: 10px;
  color: var(--sb-sky-muted);
  font-size: 14.5px;
}

.m-meta {
  gap: 8px;
  margin-top: 14px;
}

.m-pill {
  height: 32px;
  padding: 0 11px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: rgba(7, 23, 41, 0.6);
  color: var(--sb-sky-muted);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07),
    0 8px 18px -14px rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.m-pill strong {
  color: #ffe2a6;
  font-size: 13px;
}

.mobile-main .platform-dot {
  background: var(--sb-aurora);
  box-shadow: 0 0 8px rgba(95, 214, 197, 0.76);
}

.mobile-main .platform-dot.gitee {
  background: #ff8270;
  box-shadow: 0 0 8px rgba(255, 130, 112, 0.72);
}

.m-guest-cta {
  border: 1px solid rgba(243, 181, 74, 0.28);
  border-radius: 18px;
  background:
    radial-gradient(200px 110px at 96% 0%, rgba(243, 181, 74, 0.24), transparent 72%),
    radial-gradient(180px 100px at 0% 100%, rgba(95, 214, 197, 0.15), transparent 74%),
    linear-gradient(140deg, #123454 0%, #0a2138 100%);
  box-shadow: 0 18px 34px -20px rgba(0, 0, 0, 0.82),
    inset 0 1px 0 rgba(255, 255, 255, 0.09);
}

.m-guest-copy strong {
  color: #fff6e4;
}

.m-guest-copy span {
  color: rgba(225, 235, 246, 0.74);
}

.m-guest-btn {
  color: #1b1407;
  border-radius: 999px;
  background: linear-gradient(135deg, #ffe6a9 0%, var(--sb-gold) 52%, #de9625 100%);
  box-shadow: var(--sb-shadow-gold);
  font-weight: 750;
}

@media (prefers-reduced-motion: no-preference) {
  .m-head {
    animation: sb-m-rise 0.62s cubic-bezier(0.2, 0.72, 0.2, 1) both;
  }
}

@keyframes sb-m-rise {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (prefers-reduced-motion: reduce) {
  .mobile-shell::before,
  .m-head-orbit {
    animation: none !important;
  }
}

/* ===== 手机端星轨主视觉与层次 ===== */
.m-head {
  isolation: isolate;
}

.m-head::before {
  z-index: 0;
}

.m-head::after {
  z-index: 1;
}

.m-head > .eyebrow,
.m-head > h1,
.m-head > p,
.m-head > .m-meta {
  position: relative;
  z-index: 1;
}

.m-head-orbit {
  position: absolute;
  top: -38px;
  right: -34px;
  z-index: 0;
  width: 300px;
  height: 178px;
  pointer-events: none;
  opacity: 0.84;
  filter: drop-shadow(0 0 12px rgba(243, 181, 74, 0.16));
}

@media (prefers-reduced-motion: no-preference) {
  .m-head-orbit {
    animation: sb-m-orbit-in 0.8s 0.05s cubic-bezier(0.2, 0.72, 0.2, 1) both;
  }
}

@keyframes sb-m-orbit-in {
  from { opacity: 0; transform: translateY(8px) scale(0.97); }
  to { opacity: 0.84; transform: translateY(0) scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .m-head-orbit {
    animation: none !important;
  }
}
</style>
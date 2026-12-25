<template>
  <div class="desktop-shell">
    <Navi :active="myrepo ? 'myrepo' : 'repo'" @changeRepo="handleRepo" />

    <main class="container main-content">
      <section class="page-head">
        <svg class="head-orbit" viewBox="0 0 620 280" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="chart-bridge" x1="44" y1="246" x2="590" y2="48" gradientUnits="userSpaceOnUse">
              <stop stop-color="#5fd6c5" stop-opacity="0" />
              <stop offset="0.36" stop-color="#5fd6c5" stop-opacity="0.54" />
              <stop offset="0.72" stop-color="#f3b54a" stop-opacity="0.9" />
              <stop offset="1" stop-color="#f3b54a" stop-opacity="0" />
            </linearGradient>
            <linearGradient id="chart-ring" x1="250" y1="20" x2="560" y2="250" gradientUnits="userSpaceOnUse">
              <stop stop-color="#f3b54a" stop-opacity="0.5" />
              <stop offset="0.6" stop-color="#5fd6c5" stop-opacity="0.24" />
              <stop offset="1" stop-color="#5fd6c5" stop-opacity="0" />
            </linearGradient>
            <radialGradient id="chart-star" cx="0.5" cy="0.5" r="0.5">
              <stop stop-color="#fff5d8" />
              <stop offset="0.35" stop-color="#f3b54a" />
              <stop offset="1" stop-color="#f3b54a" stop-opacity="0" />
            </radialGradient>
          </defs>
          <circle cx="438" cy="86" r="130" stroke="url(#chart-ring)" stroke-width="1.2" />
          <circle cx="438" cy="86" r="188" stroke="#9bc6e8" stroke-opacity="0.16" stroke-width="1" stroke-dasharray="1 9" stroke-linecap="round" />
          <path d="M388 28a148 148 0 0 1 172 205" stroke="#f3b54a" stroke-opacity="0.45" stroke-width="1.4" stroke-linecap="round" />
          <path class="chart-bridge" d="M20 248C112 142 242 72 382 58c84-8 158 16 220 78" stroke="url(#chart-bridge)" stroke-width="1.7" />
          <path d="M100 250c74-68 168-106 270-112 80-5 146 12 196 56" stroke="#a9c7e6" stroke-opacity="0.22" stroke-width="1" stroke-dasharray="2 8" stroke-linecap="round" />
          <path d="M382 58 466 112l88-24M466 112l-32 92M338 166l96 38" stroke="#9bc6e8" stroke-opacity="0.22" stroke-width="1" />
          <circle cx="438" cy="86" r="34" fill="url(#chart-star)" fill-opacity="0.36" />
          <circle cx="438" cy="86" r="5" fill="#fff0c5" />
          <circle cx="438" cy="86" r="13" stroke="#f3b54a" stroke-opacity="0.7" stroke-width="1.1" />
          <circle cx="382" cy="58" r="3.2" fill="#fff0c5" />
          <circle cx="554" cy="88" r="2.7" fill="#f3b54a" fill-opacity="0.9" />
          <circle cx="466" cy="112" r="2.2" fill="#f3b54a" fill-opacity="0.72" />
          <circle cx="338" cy="166" r="2.5" fill="#5fd6c5" fill-opacity="0.78" />
          <circle cx="434" cy="204" r="2.2" fill="#f3b54a" fill-opacity="0.62" />
          <circle cx="236" cy="144" r="2" fill="#a9c7e6" fill-opacity="0.55" />
          <circle cx="166" cy="192" r="1.8" fill="#f3b54a" fill-opacity="0.58" />
          <circle cx="576" cy="176" r="1.7" fill="#a9c7e6" fill-opacity="0.45" />
          <path d="M428 70l2.8 8 8 2.8-8 2.8-2.8 8-2.8-8-8-2.8 8-2.8 2.8-8Z" fill="#fff3cf" />
          <path d="M546 142l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8 1.8-5Z" fill="#f3b54a" fill-opacity="0.86" />
        </svg>
        <div class="page-head-copy">
          <div class="eyebrow">
            <span class="eyebrow-dot"></span>
            {{ myrepo ? 'MY REPOSITORIES' : 'EXPLORE PROJECTS' }}
          </div>
          <h1>{{ myrepo ? '我的仓库' : '项目广场' }}</h1>
          <p>
            {{
              myrepo
                ? '把仓库放在这里，也看看谁替你点亮过。'
                : '同一作者的项目放在一起。帮别人的仓库点一颗星，自己的项目也会被看见。'
            }}
          </p>
        </div>

        <div v-if="!cardLoading && !cardError" class="page-meta">
          <span class="meta-pill">
            <strong>{{ cardCount }}</strong>
            {{ myrepo ? '个已发布仓库' : query ? '个匹配仓库' : '个互助仓库' }}
          </span>
          <span class="meta-pill">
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

      <GuideBanner v-if="!myrepo" @open="openHelp" />

      <div class="content-grid">
        <section class="list-col">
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
        </section>

        <aside class="side-col">
          <Menu />
          <ReturnFavorites />
          <Board />
        </aside>
      </div>
    </main>

    <Footer />
    <HelpGuide ref="helpGuide" />
    <ProjectDetailDialog ref="projectDetail" variant="desktop" />
    <ReturnNotifier />
    <PolicyDialog />
  </div>
</template>

<script>
import bus from '@/lib/bus.js'
import Navi from '@/desktop/navi.vue'
import Card from '@/desktop/card.vue'
import Star from '@/desktop/button/star.vue'
import Fork from '@/desktop/button/fork.vue'
import Delete from '@/desktop/button/delete.vue'
import Edit from '@/desktop/button/edit.vue'
import Footer from '@/desktop/footer.vue'
import Menu from '@/desktop/menu.vue'
import ReturnFavorites from '@/desktop/return_favorites.vue'
import Board from '@/desktop/board.vue'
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
import { getUserType, isLogin } from '@/api/login'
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
  },
  beforeUnmount() {
    bus.off('updateCard', this.updateCard)
    bus.off('updateUser', this.updateUser)
    bus.off('cardStarChanged', this.handleCardStarChanged)
    bus.off('cardForkChanged', this.handleCardForkChanged)
    bus.off('openHelp', this.openHelp)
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
    Menu,
    ReturnFavorites,
    Board,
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
.desktop-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: radial-gradient(
      960px 400px at 14% -160px,
      rgba(31, 63, 110, 0.11),
      transparent 65%
    ),
    radial-gradient(
      560px 260px at 92% -110px,
      rgba(185, 121, 30, 0.09),
      transparent 70%
    ),
    transparent;
}

.main-content {
  flex: 1;
  padding-top: 44px;
  padding-bottom: 68px;
}

.page-head {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 24px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--sb-line);
}

.page-head::after {
  content: "";
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 56px;
  height: 2px;
  background: var(--sb-star);
  opacity: 0.78;
}

.head-orbit {
  position: absolute;
  top: -44px;
  right: 120px;
  width: 460px;
  height: 160px;
  pointer-events: none;
  z-index: 0;
}

.head-orbit circle {
  transform-box: fill-box;
  transform-origin: center;
  animation: head-star-breathe 6.5s ease-in-out infinite;
}

.head-orbit circle:nth-of-type(2) {
  animation-delay: -2.1s;
}

.head-orbit circle:nth-of-type(3) {
  animation-delay: -3.7s;
}

.head-orbit circle:nth-of-type(4) {
  animation-delay: -1.2s;
}

.head-orbit circle:nth-of-type(5) {
  animation-delay: -4.6s;
}

@keyframes head-star-breathe {
  0%,
  100% {
    opacity: 0.55;
  }
  50% {
    opacity: 1;
  }
}

.page-head-copy {
  position: relative;
  z-index: 1;
  min-width: 0;
}

.page-head h1 {
  margin: 0;
  color: var(--sb-ink);
  font-family: var(--sb-font-serif-cn);
  font-size: 40px;
  font-weight: 600;
  letter-spacing: 0.03em;
  line-height: 1.2;
  text-shadow: 0 1px 0 rgba(255, 253, 248, 0.55);
}

.page-head p {
  max-width: 640px;
  margin: 12px 0 0;
  color: var(--sb-muted);
  font-size: 15.5px;
  line-height: 1.72;
}

.page-meta {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  padding-bottom: 4px;
}

.meta-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 31px;
  padding: 0 11px;
  border: 1px solid var(--sb-line);
  border-radius: 7px;
  background: rgba(253, 251, 245, 0.88);
  color: var(--sb-muted);
  font-family: var(--sb-mono);
  font-size: 12px;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.meta-pill strong {
  color: var(--sb-ink);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.platform-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--sb-navy);
}

.platform-dot.gitee {
  background: #b23a33;
}

.content-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 312px;
  gap: 24px;
  align-items: start;
}

.list-col {
  min-width: 0;
}

.side-col {
  position: sticky;
  top: 90px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

@media (max-width: 1040px) {
  .content-grid {
    grid-template-columns: minmax(0, 1fr) 280px;
    gap: 18px;
  }

  .page-head h1 {
    font-size: 34px;
  }

  .head-orbit {
    right: 40px;
    opacity: 0.75;
  }
}

@media (max-width: 920px) {
  .content-grid {
    grid-template-columns: 1fr;
  }

  .side-col {
    position: static;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: start;
  }

  .head-orbit {
    display: none;
  }
}

@media (max-width: 700px) {
  .main-content {
    padding-top: 28px;
  }

  .page-head {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
  }

  .page-head h1 {
    font-size: 28px;
  }

  .page-meta {
    padding-bottom: 0;
  }

  .side-col {
    grid-template-columns: 1fr;
  }
}

.repo-open-btn.sb-btn-ghost {
  height: 40px;
  border-color: rgba(31, 63, 110, 0.24);
  color: var(--sb-primary-ink);
  text-decoration: none;
}

.repo-open-btn.sb-btn-ghost:hover:not(:disabled) {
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

/* ===== 子夜星图主题：深靛夜空 + 暖纸星笺 + 琥珀星光 ===== */
.desktop-shell {
  position: relative;
  isolation: isolate;
  overflow-x: clip;
  color: var(--sb-sky-ink);
  background:
    radial-gradient(980px 520px at 84% -6%, rgba(95, 214, 197, 0.16), transparent 62%),
    radial-gradient(760px 520px at 4% 6%, rgba(243, 181, 74, 0.13), transparent 66%),
    radial-gradient(1200px 680px at 52% 112%, rgba(29, 79, 134, 0.34), transparent 64%),
    linear-gradient(180deg, #081827 0%, #061320 46%, #040e19 100%);
}

.desktop-shell::before {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -2;
  pointer-events: none;
  background-image:
    radial-gradient(1.5px 1.5px at 11% 17%, rgba(255, 244, 214, 0.8) 50%, transparent 52%),
    radial-gradient(1px 1px at 29% 33%, rgba(188, 224, 255, 0.56) 50%, transparent 52%),
    radial-gradient(1.6px 1.6px at 63% 12%, rgba(255, 225, 161, 0.86) 50%, transparent 52%),
    radial-gradient(1px 1px at 83% 29%, rgba(188, 224, 255, 0.5) 50%, transparent 52%),
    radial-gradient(1.2px 1.2px at 51% 47%, rgba(255, 244, 214, 0.45) 50%, transparent 52%),
    radial-gradient(1px 1px at 91% 63%, rgba(188, 224, 255, 0.46) 50%, transparent 52%),
    radial-gradient(1.3px 1.3px at 17% 71%, rgba(255, 225, 161, 0.4) 50%, transparent 52%),
    radial-gradient(1px 1px at 43% 87%, rgba(188, 224, 255, 0.38) 50%, transparent 52%),
    radial-gradient(1.5px 1.5px at 73% 81%, rgba(255, 244, 214, 0.42) 50%, transparent 52%),
    radial-gradient(1.2px 1.2px at 36% 22%, rgba(95, 214, 197, 0.44) 50%, transparent 52%);
  background-size: 560px 540px;
  opacity: 0.85;
  animation: sb-sky-twinkle 8.5s ease-in-out infinite alternate,
    sb-sky-drift 80s linear infinite;
}

@keyframes sb-sky-drift {
  from { background-position: 0 0; }
  to { background-position: 560px 540px; }
}

.desktop-shell::after {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background:
    radial-gradient(680px 320px at 78% 8%, rgba(95, 214, 197, 0.08), transparent 70%),
    radial-gradient(560px 280px at 30% 32%, rgba(243, 181, 74, 0.05), transparent 72%);
}

@keyframes sb-sky-twinkle {
  from { opacity: 0.64; }
  to { opacity: 0.98; }
}

.main-content {
  padding-top: 42px;
  padding-bottom: 84px;
}

.page-head {
  position: relative;
  align-items: flex-end;
  gap: 30px;
  margin-bottom: 26px;
  padding: 28px 0 32px;
  border-bottom: 1px solid rgba(243, 181, 74, 0.2);
}

.page-head::before {
  content: "";
  position: absolute;
  top: -120px;
  right: -80px;
  width: 640px;
  height: 450px;
  z-index: 0;
  pointer-events: none;
  background: radial-gradient(closest-side, rgba(243, 181, 74, 0.16), rgba(95, 214, 197, 0.08) 48%, transparent 76%);
}

.page-head::after {
  bottom: -1px;
  left: 0;
  width: 96px;
  height: 3px;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--sb-aurora), var(--sb-gold));
  box-shadow: 0 0 18px rgba(243, 181, 74, 0.62);
  opacity: 1;
}

.page-head-copy {
  position: relative;
  z-index: 2;
  max-width: 720px;
}

.page-head h1 {
  color: var(--sb-sky-ink);
  font-size: clamp(46px, 4.8vw, 66px);
  font-weight: 600;
  letter-spacing: 0.015em;
  line-height: 1.1;
  text-shadow: 0 14px 36px rgba(0, 0, 0, 0.42);
}

.page-head p {
  max-width: 620px;
  margin-top: 14px;
  color: var(--sb-sky-muted);
  font-size: 16px;
  line-height: 1.75;
}

.head-orbit {
  top: -78px;
  right: -42px;
  width: 600px;
  height: 270px;
  z-index: 1;
  opacity: 0.94;
  filter: drop-shadow(0 0 18px rgba(243, 181, 74, 0.08));
}

.head-orbit circle:not([stroke]) {
  animation: head-star-breathe 5.6s ease-in-out infinite;
}

.head-orbit circle:nth-of-type(3) { animation-delay: -1.4s; }
.head-orbit .chart-bridge {
  filter: drop-shadow(0 0 6px rgba(243, 181, 74, 0.34));
  animation: sb-bridge-glow 6s ease-in-out infinite alternate;
}

@keyframes sb-bridge-glow {
  from { opacity: 0.72; }
  to { opacity: 1; }
}

.page-meta {
  z-index: 2;
  gap: 9px;
  padding-bottom: 5px;
}

.meta-pill {
  height: 35px;
  padding: 0 13px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: rgba(7, 23, 41, 0.6);
  color: var(--sb-sky-muted);
  font-size: 12px;
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.08) inset, 0 10px 22px -14px rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.meta-pill strong {
  color: #ffe2a6;
  font-size: 14px;
  font-weight: 750;
}

.page-head .platform-dot {
  width: 7px;
  height: 7px;
  background: var(--sb-aurora);
  box-shadow: 0 0 9px rgba(95, 214, 197, 0.78);
}

.page-head .platform-dot.gitee {
  background: #ff8270;
  box-shadow: 0 0 9px rgba(255, 130, 112, 0.76);
}

.content-grid {
  gap: 26px;
}

.side-col {
  top: 92px;
  gap: 16px;
}

@media (prefers-reduced-motion: no-preference) {
  .page-head-copy {
    animation: sb-hero-rise 0.7s cubic-bezier(0.2, 0.72, 0.2, 1) both;
  }
  .page-meta {
    animation: sb-hero-rise 0.7s 0.12s cubic-bezier(0.2, 0.72, 0.2, 1) both;
  }
  .head-orbit {
    animation: sb-chart-enter 1s 0.05s cubic-bezier(0.2, 0.72, 0.2, 1) both;
  }
}

@keyframes sb-hero-rise {
  from { opacity: 0; transform: translateY(18px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes sb-chart-enter {
  from { opacity: 0; transform: translateY(10px) scale(0.98); }
  to { opacity: 0.94; transform: translateY(0) scale(1); }
}

@media (max-width: 1040px) {
  .head-orbit {
    right: -110px;
    opacity: 0.62;
  }
  .page-head h1 {
    font-size: clamp(40px, 5.4vw, 54px);
  }
}

@media (max-width: 920px) {
  .head-orbit {
    display: none;
  }
  .page-head::before {
    right: -220px;
    opacity: 0.75;
  }
}

@media (max-width: 700px) {
  .main-content {
    padding-top: 28px;
  }
  .page-head {
    padding: 16px 0 24px;
  }
  .page-head h1 {
    font-size: 36px;
  }
  .page-head p {
    font-size: 15px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .desktop-shell::before,
  .head-orbit .chart-bridge,
  .head-orbit circle:not([stroke]) {
    animation: none !important;
  }
}
</style>
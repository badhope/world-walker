<template>
  <el-dialog
    v-model="visible"
    class="sb-dialog project-detail-dialog"
    width="min(760px, 94vw)"
    align-center
    append-to-body
    :show-close="false"
    @closed="handleClosed"
  >
    <template #header>
      <div class="dialog-head">
        <div>
          <span class="dialog-kicker">项目档案</span>
          <h2 class="dialog-title">项目详情</h2>
        </div>
        <button
          class="dialog-close"
          type="button"
          aria-label="关闭项目详情"
          @click="visible = false"
        >
          <AppIcon name="x" :size="17" />
        </button>
      </div>
    </template>

    <div ref="detailBody" class="detail-body">
      <div v-if="loading" class="detail-state">
        <span class="detail-skeleton is-mark"></span>
        <div class="detail-skeleton-copy">
          <span class="detail-skeleton is-title"></span>
          <span class="detail-skeleton is-line"></span>
          <span class="detail-skeleton is-line is-short"></span>
        </div>
        <p>正在打开项目详情…</p>
      </div>

      <div v-else-if="error" class="detail-state is-error">
        <span class="detail-error-icon"><AppIcon name="alert" :size="22" /></span>
        <p>{{ error }}</p>
        <button
          class="sb-btn sb-btn-ghost sb-btn-sm"
          type="button"
          @click="retry"
        >
          重新加载
        </button>
      </div>

      <template v-else-if="card">
        <section class="detail-hero">
          <div class="detail-heading">
            <span class="repo-mark detail-mark" :class="repoTone(card.title)" aria-hidden="true">
              {{ repoInitial(card.title) }}
            </span>
            <div class="detail-heading-main">
              <div class="detail-title-row">
                <a
                  class="detail-repo-name"
                  :href="card.title"
                  :title="card.title"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {{ repoName }}
                  <AppIcon name="arrow-up-right" :size="14" />
                </a>
                <span class="detail-type-chip">
                  <span class="platform-dot" :class="(card.type || 'GitHub').toLowerCase()"></span>
                  {{ card.type || 'GitHub' }}
                </span>
                <span v-if="card.repo?.archived" class="detail-archived-chip">已归档</span>
              </div>
              <div class="detail-author-row">
                <span class="detail-owner-avatar">
                  <span class="detail-avatar-fallback">{{ ownerInitial }}</span>
                  <img
                    v-if="ownerAvatar && !ownerAvatarBroken"
                    :src="ownerAvatar"
                    alt=""
                    loading="lazy"
                    referrerpolicy="no-referrer"
                    @error="ownerAvatarBroken = true"
                  />
                </span>
                <span class="detail-owner-name">{{ ownerName }}</span>
                <span class="detail-author-sep">·</span>
                <span class="detail-author-role">{{ card.isOwner ? '你发布的项目' : '项目作者' }}</span>
              </div>
            </div>
          </div>

          <p class="detail-desc">{{ description }}</p>
          <p v-if="officialDescription" class="detail-official">
            <span class="detail-official-tag">仓库简介</span>{{ officialDescription }}
          </p>

          <div class="detail-meta">
            <span v-if="card.repo?.language" class="detail-chip lang">
              <span class="lang-dot"></span>
              {{ card.repo.language }}
            </span>
            <span v-if="card.repo" class="detail-chip stat">
              <strong>{{ Number(card.repo.stars) || 0 }}</strong> 平台 Star
              <span class="detail-meta-sep">·</span>
              <strong>{{ Number(card.repo.forks) || 0 }}</strong> Fork
            </span>
            <span class="detail-chip reward">
              <AppIcon name="star-filled" :size="13" />
              本站帮点 <strong>{{ Number(card.starCount) || 0 }}</strong>
            </span>
            <span class="detail-chip fork-stat">
              <AppIcon name="fork" :size="12" />
              本站 Fork <strong>{{ Number(card.forkCount) || 0 }}</strong>
            </span>
            <span v-if="updatedLabel" class="detail-chip time">
              <AppIcon name="clock" :size="13" />
              {{ updatedLabel }}
            </span>
          </div>

          <div v-if="topics.length || homepageUrl" class="detail-extras">
            <div v-if="topics.length" class="detail-topics" aria-label="仓库主题">
              <span v-for="topic in topics" :key="topic" class="detail-topic">#{{ topic }}</span>
            </div>
            <a
              v-if="homepageUrl"
              class="detail-homepage"
              :href="homepageUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              <AppIcon name="link" :size="13" />
              项目主页
              <AppIcon name="arrow-up-right" :size="12" />
            </a>
          </div>
        </section>

        <section class="detail-actions" aria-label="项目操作">
          <template v-if="card.isOwner">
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
              class="sb-btn sb-btn-ghost sb-btn-sm detail-repo-link"
              :href="card.title"
              target="_blank"
              rel="noopener noreferrer"
            >
              <AppIcon name="arrow-up-right" :size="15" />
              查看仓库
            </a>
            <component
              :is="editComponent"
              :card="card"
            />
            <component
              :is="deleteComponent"
              :card="card"
            />
            <ShareButton :card="card" label="分享给朋友" />
          </template>
          <template v-else-if="loggedIn">
            <component
              :is="starComponent"
              :card="card"
              :cooldown="starCooldown"
              @star="triggerStar"
            />
            <component
              :is="forkComponent"
              :card="card"
              :cooldown="forkCooldown"
              @fork="triggerFork"
            />
            <a
              class="sb-btn sb-btn-ghost sb-btn-sm detail-repo-link"
              :href="card.title"
              target="_blank"
              rel="noopener noreferrer"
            >
              <AppIcon name="arrow-up-right" :size="15" />
              查看仓库
            </a>
            <ShareButton :card="card" label="分享" />
          </template>
          <template v-else>
            <button
              class="sb-btn sb-btn-primary sb-btn-sm detail-login-btn"
              type="button"
              @click="loginNow"
            >
              <AppIcon name="github" :size="16" />
              登录 {{ card.type || 'GitHub' }} 帮点 Star
            </button>
            <a
              class="sb-btn sb-btn-ghost sb-btn-sm detail-repo-link"
              :href="card.title"
              target="_blank"
              rel="noopener noreferrer"
            >
              <AppIcon name="arrow-up-right" :size="15" />
              查看仓库
            </a>
            <ShareButton :card="card" label="分享" />
          </template>
        </section>
        <p v-if="card.isOwner" class="detail-owner-tip">
          这是你发布的项目：把链接分享给朋友，他们登录后就能帮你点 Star 或 Fork。
        </p>

        <section class="detail-section detail-helpers">
          <div class="detail-section-head">
            <h3>谁帮过这个项目</h3>
            <span v-if="hasHelpers" class="detail-section-sub">
              近 {{ helperTotal }} 次互助
            </span>
          </div>

          <template v-if="hasHelpers">
            <div v-if="starHelpers.length" class="helper-group">
              <span class="helper-label">
                <AppIcon name="star-filled" :size="13" />
                帮点 Star
              </span>
              <ul class="helper-list">
                <li
                  v-for="(helper, index) in starHelpers"
                  :key="'star-' + helperKey(helper, index)"
                  class="helper-chip"
                  :title="helperTitle(helper, 'star')"
                >
                  <span class="helper-avatar">
                    <span class="helper-avatar-fallback">{{ nameInitial(helper.name) }}</span>
                    <img
                      v-if="helperAvatar(helper) && !isAvatarBroken('star', helper, index)"
                      :src="helperAvatar(helper)"
                      alt=""
                      loading="lazy"
                      referrerpolicy="no-referrer"
                      @error="markAvatarBroken('star', helper, index)"
                    />
                  </span>
                  <span class="helper-name">{{ helper.name }}</span>
                </li>
              </ul>
            </div>

            <div v-if="forkHelpers.length" class="helper-group">
              <span class="helper-label">
                <AppIcon name="fork" :size="13" />
                Fork 仓库
              </span>
              <ul class="helper-list">
                <li
                  v-for="(helper, index) in forkHelpers"
                  :key="'fork-' + helperKey(helper, index)"
                  class="helper-chip"
                  :title="helperTitle(helper, 'fork')"
                >
                  <span class="helper-avatar">
                    <span class="helper-avatar-fallback">{{ nameInitial(helper.name) }}</span>
                    <img
                      v-if="helperAvatar(helper) && !isAvatarBroken('fork', helper, index)"
                      :src="helperAvatar(helper)"
                      alt=""
                      loading="lazy"
                      referrerpolicy="no-referrer"
                      @error="markAvatarBroken('fork', helper, index)"
                    />
                  </span>
                  <span class="helper-name">{{ helper.name }}</span>
                </li>
              </ul>
            </div>

            <p v-if="hasMoreHelpers" class="helper-more">
              这里只展示最近 8 位伙伴，完整次数已计入上方本站帮点与 Fork。
            </p>
          </template>
          <p v-else class="helper-empty">{{ helperEmptyText }}</p>
        </section>

        <section v-if="ownerCards.length" class="detail-section detail-owner-others">
          <div class="detail-section-head">
            <h3>{{ ownerName }} 的其他项目</h3>
            <span class="detail-section-sub">{{ ownerCards.length }} 个</span>
          </div>
          <ul class="other-list">
            <li v-for="item in ownerCards" :key="item.id" class="other-item">
              <button class="other-btn" type="button" @click="switchCard(item)">
                <span class="repo-mark other-mark" :class="repoTone(item.title)" aria-hidden="true">
                  {{ repoInitial(item.title) }}
                </span>
                <span class="other-main">
                  <strong>{{ repoShortName(item.title) }}</strong>
                  <small>{{ otherDescription(item) }}</small>
                </span>
                <span class="other-stats">
                  <span><AppIcon name="star-filled" :size="11" /> {{ Number(item.starCount) || 0 }}</span>
                  <span><AppIcon name="fork" :size="11" /> {{ Number(item.forkCount) || 0 }}</span>
                </span>
                <AppIcon name="chevron-right" :size="15" />
              </button>
            </li>
          </ul>
        </section>
      </template>
    </div>
  </el-dialog>
</template>

<script>
import bus from '@/lib/bus.js'
import AppIcon from '@/components/AppIcon.vue'
import ShareButton from '@/components/ShareButton.vue'
import DesktopStar from '@/desktop/button/star.vue'
import MobileStar from '@/mobile/button/star.vue'
import DesktopFork from '@/desktop/button/fork.vue'
import MobileFork from '@/mobile/button/fork.vue'
import DesktopEdit from '@/desktop/button/edit.vue'
import MobileEdit from '@/mobile/button/edit.vue'
import DesktopDelete from '@/desktop/button/delete.vue'
import MobileDelete from '@/mobile/button/delete.vue'
import { getSharedCard } from '@/api/api'
import { goLogin, isLogin, getUserType } from '@/api/login'
import { getRepoFullName } from '@/lib/share.js'
import { getPastTimeString } from '@/utils/time'
import { avatarUrl } from '@/lib/avatar.js'

export default {
  name: 'ProjectDetailDialog',
  components: {
    AppIcon,
    ShareButton,
    DesktopStar,
    MobileStar,
    DesktopFork,
    MobileFork,
    DesktopEdit,
    MobileEdit,
    DesktopDelete,
    MobileDelete,
  },
  props: {
    variant: {
      type: String,
      default: 'desktop',
    },
  },
  data() {
    return {
      visible: false,
      loading: false,
      error: '',
      card: null,
      loggedIn: false,
      lastCardId: '',
      lastType: 'GitHub',
      requestSeq: 0,
      starCooldown: false,
      forkCooldown: false,
      ownerAvatarBroken: false,
      brokenAvatars: {},
    }
  },
  computed: {
    starComponent() {
      return this.variant === 'mobile' ? 'MobileStar' : 'DesktopStar'
    },
    forkComponent() {
      return this.variant === 'mobile' ? 'MobileFork' : 'DesktopFork'
    },
    editComponent() {
      return this.variant === 'mobile' ? 'MobileEdit' : 'DesktopEdit'
    },
    deleteComponent() {
      return this.variant === 'mobile' ? 'MobileDelete' : 'DesktopDelete'
    },
    repoName() {
      return this.card ? getRepoFullName(this.card.title) : ''
    },
    ownerName() {
      return String(this.card?.owner?.name || '').trim() || '匿名作者'
    },
    ownerAvatar() {
      return avatarUrl(this.card?.owner?.avatar)
    },
    ownerInitial() {
      return this.nameInitial(this.ownerName)
    },
    description() {
      const context = String(this.card?.context || '').trim()
      const repoDesc = String(this.card?.repo?.description || '').trim()
      return context || repoDesc || '作者还没有补充项目简介。'
    },
    officialDescription() {
      const context = String(this.card?.context || '').trim()
      const repoDesc = String(this.card?.repo?.description || '').trim()
      if (!context || !repoDesc) return ''
      const a = this.normalizeText(context)
      const b = this.normalizeText(repoDesc)
      if (!a || !b || a === b || a.includes(b) || b.includes(a)) return ''
      return repoDesc
    },
    topics() {
      const raw = this.card?.repo?.topics
      if (!Array.isArray(raw)) return []
      return raw
        .map((item) => String(item || '').trim())
        .filter(Boolean)
        .slice(0, 6)
    },
    homepageUrl() {
      const raw = String(this.card?.repo?.homepage || '').trim()
      return /^https?:\/\//i.test(raw) ? raw : ''
    },
    updatedLabel() {
      if (!this.card) return ''
      if (this.card.repo?.pushedAt) {
        return `最近推送 ${getPastTimeString(this.card.repo.pushedAt)}`
      }
      if (this.card.updatedAt) {
        return `最近活跃 ${getPastTimeString(this.card.updatedAt)}`
      }
      return ''
    },
    starHelpers() {
      const list = this.card?.starHelpers
      return Array.isArray(list) ? list : []
    },
    forkHelpers() {
      const list = this.card?.forkHelpers
      return Array.isArray(list) ? list : []
    },
    ownerCards() {
      const list = this.card?.ownerCards
      return Array.isArray(list) ? list : []
    },
    hasHelpers() {
      return this.starHelpers.length > 0 || this.forkHelpers.length > 0
    },
    helperTotal() {
      return this.starHelpers.length + this.forkHelpers.length
    },
    hasMoreHelpers() {
      if (!this.card) return false
      return (
        (Number(this.card.starCount) || 0) > this.starHelpers.length ||
        (Number(this.card.forkCount) || 0) > this.forkHelpers.length
      )
    },
    helperEmptyText() {
      if (this.card?.isOwner) {
        return '还没有人帮点或 Fork。把链接分享给朋友，他们登录后就能帮你点亮第一颗星。'
      }
      return '还没有人帮点或 Fork，你可以成为第一个点亮它的人。'
    },
  },
  mounted() {
    bus.on('cardStarChanged', this.handleCardChanged)
    bus.on('cardForkChanged', this.handleCardChanged)
    bus.on('cardUpdated', this.handleCardUpdated)
    bus.on('cardDeleted', this.handleCardDeleted)
  },
  beforeUnmount() {
    bus.off('cardStarChanged', this.handleCardChanged)
    bus.off('cardForkChanged', this.handleCardChanged)
    bus.off('cardUpdated', this.handleCardUpdated)
    bus.off('cardDeleted', this.handleCardDeleted)
  },
  methods: {
    getPastTimeString,
    open(cardId, type) {
      const safeType = type || getUserType() || 'GitHub'
      this.visible = true
      this.card = null
      this.error = ''
      this.loggedIn = isLogin(safeType)
      this.starCooldown = false
      this.forkCooldown = false
      this.ownerAvatarBroken = false
      this.brokenAvatars = {}
      this.loadDetail(cardId, safeType)
    },
    async loadDetail(cardId, type, options = {}) {
      const seq = ++this.requestSeq
      this.lastCardId = cardId
      this.lastType = type
      if (!options.quiet) {
        this.loading = true
        this.error = ''
        this.card = null
      }
      const res = await getSharedCard(type, cardId)
      if (seq !== this.requestSeq) return
      if (!res.card) {
        if (options.quiet) return
        this.card = null
        this.error = res.error || '这个项目暂时打不开，可能已被作者删除。'
        this.loading = false
        return
      }
      this.card = res.card
      this.loggedIn = isLogin(res.card.type || type)
      this.ownerAvatarBroken = false
      this.brokenAvatars = {}
      this.loading = false
      this.error = ''
      if (options.resetScroll) {
        this.$nextTick(() => {
          this.$refs.detailBody?.scrollTo({ top: 0 })
        })
      }
    },
    retry() {
      if (this.lastCardId) {
        this.loadDetail(this.lastCardId, this.lastType)
      }
    },
    switchCard(item) {
      if (!item || !item.id) return
      const type = item.type || this.card?.type || this.lastType
      this.loggedIn = isLogin(type)
      this.loadDetail(item.id, type, { resetScroll: true })
    },
    loginNow() {
      goLogin(this.card?.type || this.lastType || getUserType())
    },
    triggerStar() {
      this.starCooldown = true
      setTimeout(() => {
        this.starCooldown = false
      }, 2000)
    },
    triggerFork() {
      this.forkCooldown = true
      setTimeout(() => {
        this.forkCooldown = false
      }, 2000)
    },
    handleCardChanged(info = {}) {
      if (!this.visible || !this.card) return
      if (String(info.cardId) !== String(this.card.id)) return
      if (info.starCount != null) this.card.starCount = info.starCount
      if (info.starred) this.card.starred = true
      if (info.forkCount != null) this.card.forkCount = info.forkCount
      if (info.forked) this.card.forked = true
      this.loadDetail(this.card.id, this.card.type || this.lastType, {
        quiet: true,
      })
    },
    handleCardUpdated(info = {}) {
      if (!this.visible || !this.card) return
      if (String(info.cardId) !== String(this.card.id)) return
      this.loadDetail(this.card.id, this.card.type || this.lastType, {
        quiet: true,
      })
    },
    handleCardDeleted(info = {}) {
      if (!this.visible || !this.card) return
      if (String(info.cardId) !== String(this.card.id)) return
      this.visible = false
      this.card = null
    },
    helperAvatar(helper) {
      return avatarUrl(helper?.avatar)
    },
    handleClosed() {
      this.requestSeq += 1
      this.visible = false
      this.loading = false
      this.error = ''
      this.card = null
      this.lastCardId = ''
      this.brokenAvatars = {}
    },
    normalizeText(value) {
      return String(value || '')
        .toLowerCase()
        .replace(/[\s，。,.!?！？：:；;、"'“”‘’（）()\-—_]/g, '')
    },
    nameInitial(name) {
      return String(name || 'S').trim().charAt(0).toUpperCase() || 'S'
    },
    repoInitial(title) {
      const name = getRepoFullName(title)
      const leaf = (name.includes('/') ? name.split('/').pop() : name) || '#'
      return leaf.trim().charAt(0).toUpperCase() || '#'
    },
    repoShortName(title) {
      const name = getRepoFullName(title)
      return name.includes('/') ? name.split('/').pop() : name
    },
    repoTone(title) {
      const text = String(title || '')
      let hash = 0
      for (let i = 0; i < text.length; i += 1) {
        hash = (hash * 31 + text.charCodeAt(i)) >>> 0
      }
      return `tone-${hash % 5}`
    },
    otherDescription(item) {
      return (
        String(item.context || '').trim() ||
        String(item.repo?.description || '').trim() ||
        '暂无简介'
      )
    },
    helperKey(helper, index) {
      return `${helper.name || 'helper'}-${helper.createdAt || index}`
    },
    avatarKey(kind, helper, index) {
      return `${kind}-${this.helperKey(helper, index)}`
    },
    isAvatarBroken(kind, helper, index) {
      return Boolean(this.brokenAvatars[this.avatarKey(kind, helper, index)])
    },
    markAvatarBroken(kind, helper, index) {
      this.brokenAvatars = {
        ...this.brokenAvatars,
        [this.avatarKey(kind, helper, index)]: true,
      }
    },
    helperTitle(helper, kind) {
      const time = helper.createdAt ? getPastTimeString(helper.createdAt) : ''
      const verb = kind === 'star' ? '帮点了 Star' : 'Fork 了仓库'
      return time ? `${helper.name} · ${time}${verb}` : `${helper.name} · ${verb}`
    },
  },
}
</script>

<style scoped>
:global(.el-dialog.project-detail-dialog .el-dialog__body) {
  padding: 14px 24px 22px;
  overflow: hidden;
}

.detail-body {
  max-height: min(72vh, 740px);
  margin-right: -6px;
  padding-right: 6px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: rgba(143, 152, 176, 0.45) transparent;
}

.detail-body::-webkit-scrollbar {
  width: 6px;
}

.detail-body::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgba(143, 152, 176, 0.4);
}

.detail-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 34px 12px 30px;
  color: var(--sb-muted);
  font-size: 13px;
  text-align: center;
}

.detail-state p {
  margin: 0;
  line-height: 1.7;
}

.detail-state.is-error .detail-error-icon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: #f8edda;
  color: #865615;
}

.detail-skeleton {
  display: block;
  border-radius: 8px;
  background: linear-gradient(90deg, #efe9dc 25%, #fbf8f1 50%, #efe9dc 75%);
  background-size: 200% 100%;
  animation: detail-shimmer 1.2s linear infinite;
}

.detail-state .detail-skeleton.is-mark {
  width: 48px;
  height: 48px;
  border-radius: 14px;
}

.detail-skeleton-copy {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: min(360px, 80%);
}

.detail-skeleton.is-title {
  width: 62%;
  height: 18px;
}

.detail-skeleton.is-line {
  width: 100%;
  height: 12px;
}

.detail-skeleton.is-line.is-short {
  width: 72%;
}

@keyframes detail-shimmer {
  to {
    background-position: -200% 0;
  }
}

.detail-hero {
  padding: 16px 16px 15px;
  border: 1px solid var(--sb-line);
  border-radius: 12px;
  background: linear-gradient(180deg, #fdfbf5 0%, #f8f3e9 100%);
}

.detail-heading {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}

.repo-mark.detail-mark {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  border-radius: 14px;
  color: #ffffff;
  font-size: 19px;
  font-weight: 750;
  box-shadow: 0 8px 18px -10px rgba(17, 31, 66, 0.45);
}

.detail-heading-main {
  min-width: 0;
  flex: 1;
}

.detail-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.detail-repo-name {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  color: var(--sb-ink);
  font-size: 18px;
  font-weight: 720;
  letter-spacing: -0.015em;
  line-height: 1.35;
  overflow-wrap: anywhere;
  text-decoration: none;
}

.detail-repo-name:hover {
  color: var(--sb-primary);
}

.detail-repo-name .app-icon {
  flex-shrink: 0;
  color: var(--sb-faint);
}

.detail-type-chip,
.detail-archived-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 9px;
  border: 1px solid var(--sb-line);
  border-radius: 999px;
  background: var(--sb-surface);
  color: var(--sb-muted);
  font-family: var(--sb-mono);
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}

.detail-archived-chip {
  border-color: #e7d1ac;
  background: var(--sb-star-soft);
  color: var(--sb-star-ink);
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

.detail-author-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 7px;
  color: var(--sb-muted);
  font-size: 12px;
  line-height: 1.5;
}

.detail-owner-avatar {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 50%;
  background: #f1e9dc;
  color: var(--sb-primary);
  font-size: 10px;
  font-weight: 700;
}

.detail-owner-avatar img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: transparent;
}

.detail-owner-name {
  color: var(--sb-ink);
  font-weight: 650;
}

.detail-author-sep {
  color: var(--sb-faint);
}

.detail-desc {
  margin: 12px 0 0;
  color: var(--sb-text);
  font-size: 14px;
  line-height: 1.75;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.detail-official {
  margin: 8px 0 0;
  color: var(--sb-muted);
  font-size: 12.5px;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.detail-official-tag {
  display: inline-block;
  margin-right: 6px;
  padding: 1px 6px;
  border-radius: 5px;
  background: #f1e9dc;
  color: #665f55;
  font-size: 11.5px;
  font-weight: 600;
  vertical-align: 1px;
}

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
}

.detail-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 28px;
  padding: 3px 9px;
  border: 1px solid var(--sb-line);
  border-radius: 999px;
  background: var(--sb-surface);
  color: var(--sb-muted);
  font-size: 12.5px;
  line-height: 1.35;
}

.detail-chip strong {
  color: var(--sb-ink);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.detail-chip .app-icon {
  color: var(--sb-faint);
}

.detail-chip.lang .lang-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #49688f;
}

.detail-chip.reward {
  border-color: #e7d3af;
  background: var(--sb-star-soft);
  color: var(--sb-star-ink);
}

.detail-chip.reward strong {
  color: var(--sb-star-ink);
}

.detail-chip.reward .app-icon {
  color: var(--sb-gold);
}

.detail-chip.fork-stat .app-icon {
  color: #766e60;
}

.detail-meta-sep {
  margin: 0 2px;
  color: var(--sb-faint);
}

.detail-extras {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  margin-top: 11px;
}

.detail-topics {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.detail-topic {
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(29, 79, 134, 0.09);
  color: var(--sb-primary);
  font-family: var(--sb-mono);
  font-size: 11.5px;
  line-height: 1.5;
}

.detail-homepage {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--sb-primary);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.detail-homepage:hover {
  text-decoration: underline;
}

.detail-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
}

.detail-actions :deep(.star-btn),
.detail-actions :deep(.fork-btn) {
  min-width: 112px;
}

.detail-actions :deep(.share-trigger),
.detail-repo-link,
.detail-login-btn,
.own-disabled-btn {
  height: 38px;
}

.detail-repo-link {
  text-decoration: none;
}

.own-disabled-btn {
  opacity: 0.55;
  cursor: not-allowed;
}

.detail-owner-tip {
  margin: 9px 0 0;
  padding: 8px 10px;
  border-radius: 9px;
  background: #f9f4ea;
  color: #6f6a62;
  font-size: 12px;
  line-height: 1.6;
}

.detail-section {
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--sb-line);
}

.detail-section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.detail-section-head h3 {
  margin: 0;
  color: var(--sb-ink);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.detail-section-sub {
  color: var(--sb-faint);
  font-family: var(--sb-mono);
  font-size: 11.5px;
  white-space: nowrap;
}

.helper-group + .helper-group {
  margin-top: 11px;
}

.helper-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 7px;
  color: var(--sb-muted);
  font-size: 11.5px;
  font-weight: 600;
}

.helper-label .app-icon {
  color: var(--sb-gold);
}

.helper-group + .helper-group .helper-label .app-icon {
  color: #766e60;
}

.helper-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.helper-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 3px 10px 3px 5px;
  border: 1px solid var(--sb-line);
  border-radius: 999px;
  background: var(--sb-surface);
  color: var(--sb-text);
  font-size: 12.5px;
  line-height: 1.4;
}

.helper-avatar {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 50%;
  background: #f1e9dc;
  color: var(--sb-primary);
  font-size: 10px;
  font-weight: 700;
}

.helper-avatar img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: transparent;
}

.helper-name {
  overflow: hidden;
  max-width: 140px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.helper-more,
.helper-empty {
  margin: 9px 0 0;
  color: var(--sb-faint);
  font-size: 11.5px;
  line-height: 1.65;
}

.helper-empty {
  margin-top: 0;
  padding: 10px 11px;
  border: 1px dashed var(--sb-line);
  border-radius: 10px;
  background: var(--sb-surface-muted);
  color: var(--sb-muted);
  font-size: 12.5px;
}

.other-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.other-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border: 1px solid var(--sb-line);
  border-radius: 12px;
  background: var(--sb-surface);
  color: inherit;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.16s ease, background 0.16s ease, transform 0.16s ease;
}

.other-btn:hover {
  border-color: rgba(31, 63, 110, 0.32);
  background: #fbf7ee;
  transform: translateY(-1px);
}

.other-mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border-radius: 10px;
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
}

.other-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.other-main strong {
  overflow: hidden;
  color: var(--sb-ink);
  font-size: 13px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.other-main small {
  overflow: hidden;
  color: var(--sb-muted);
  font-size: 12px;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.other-stats {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  color: var(--sb-faint);
  font-family: var(--sb-mono);
  font-size: 11.5px;
}

.other-stats span {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.other-stats .app-icon {
  color: var(--sb-faint);
}

.other-btn > .app-icon {
  flex-shrink: 0;
  color: var(--sb-faint);
}

.other-btn:hover > .app-icon {
  color: var(--sb-primary);
}

@media (max-width: 640px) {
  :global(.el-dialog.project-detail-dialog) {
    width: calc(100vw - 20px) !important;
    margin: auto;
    border-radius: 22px;
  }

  :global(.el-dialog.project-detail-dialog .el-dialog__header) {
    padding: 18px 18px 0;
  }

  :global(.el-dialog.project-detail-dialog .el-dialog__body) {
    padding: 12px 18px 18px;
  }

  :global(.project-detail-dialog .dialog-title) {
    font-size: 19px;
  }

  .detail-body {
    max-height: calc(100vh - 186px);
  }

  .detail-hero {
    padding: 13px;
    border-radius: 14px;
  }

  .repo-mark.detail-mark {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    font-size: 17px;
  }

  .detail-repo-name {
    font-size: 16px;
  }

  .detail-desc {
    margin-top: 10px;
    font-size: 13.5px;
  }

  .detail-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .detail-actions :deep(.star-btn),
  .detail-actions :deep(.fork-btn),
  .detail-actions :deep(.share-trigger),
  .detail-repo-link,
  .detail-login-btn,
  .own-disabled-btn {
    width: 100%;
    height: 42px;
    min-width: 0;
    justify-content: center;
    font-size: 13px;
  }

  .detail-login-btn {
    grid-column: 1 / -1;
  }

  .detail-section {
    margin-top: 15px;
    padding-top: 13px;
  }

  .other-stats {
    gap: 6px;
    font-size: 11.5px;
  }

  .helper-name {
    max-width: 90px;
  }
}

@media (max-width: 370px) {
  :global(.el-dialog.project-detail-dialog .el-dialog__header) {
    padding: 16px 15px 0;
  }

  :global(.el-dialog.project-detail-dialog .el-dialog__body) {
    padding: 10px 15px 16px;
  }

  .detail-meta {
    gap: 5px;
  }

  .detail-chip {
    font-size: 10.8px;
  }

  .other-stats {
    display: none;
  }
}
</style>
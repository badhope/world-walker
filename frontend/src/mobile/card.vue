<template>
  <div v-if="loading" class="m-card-list" aria-hidden="true">
    <div v-for="n in 3" :key="n" class="m-card m-skeleton-card">
      <div class="m-skeleton-head">
        <div class="sk-block m-sk-mark"></div>
        <div class="m-skeleton-lines">
          <div class="sk-block m-sk-title"></div>
          <div class="sk-block m-sk-sub"></div>
        </div>
      </div>
      <div class="sk-block m-sk-desc"></div>
      <div class="sk-block m-sk-desc short"></div>
      <div class="m-skeleton-chips">
        <div class="sk-block m-sk-chip"></div>
        <div class="sk-block m-sk-chip"></div>
      </div>
      <div class="sk-block m-sk-btn"></div>
    </div>
  </div>

  <div v-else-if="error" class="m-empty">
    <div class="empty-icon">
      <AppIcon name="compass" :size="24" />
    </div>
    <h3>仓库列表没有加载出来</h3>
    <p>{{ error }}</p>
    <button
      class="sb-btn sb-btn-ghost sb-btn-sm retry-btn"
      type="button"
      @click="$emit('retry')"
    >
      重新加载
    </button>
  </div>

  <template v-else>
    <div v-if="!displayGroups.length" class="m-empty">
      <div class="empty-icon">
        <AppIcon :name="myrepo ? 'repo' : 'compass'" :size="24" />
      </div>
      <h3>
        {{
          myrepo
            ? '还没有发布过仓库'
            : query
              ? '没有找到匹配的仓库'
              : '这里暂时安静'
        }}
      </h3>
      <p>
        {{
          myrepo
            ? '点击右下角的「发布仓库」，让社区里的伙伴来帮点 Star。'
            : query
              ? '换个关键词试试，或清空搜索查看全部项目。'
              : '项目广场还没有仓库，不如先发布第一个。'
        }}
      </p>
      <button
        v-if="!myrepo && query"
        class="sb-btn sb-btn-ghost sb-btn-sm retry-btn"
        type="button"
        @click="$emit('clear-search')"
      >
        清空搜索
      </button>
    </div>

    <div v-else class="m-card-list" :class="{ 'is-grouped': groups.length }">
      <section
        v-for="group in displayGroups"
        :key="groupKey(group)"
        class="m-owner-group"
        :class="{ 'is-flat': !group.owner }"
      >
        <header v-if="group.owner" class="m-owner-head">
          <div class="m-owner-row">
            <div class="m-owner-avatar" aria-hidden="true">
              <span class="m-owner-avatar-fallback">{{ ownerInitial(group.owner.name) }}</span>
              <img
                v-if="avatarUrl(group.owner.avatar)"
                :src="avatarUrl(group.owner.avatar)"
                alt=""
                loading="lazy"
                decoding="async"
                referrerpolicy="no-referrer"
                @error="hideAvatar"
              />
            </div>

            <div class="m-owner-main">
              <div class="m-owner-name-row">
                <h2 class="m-owner-name">{{ group.owner.name }}</h2>
                <span class="m-owner-count">{{ group.cards.length }} 个仓库</span>
              </div>
            </div>

            <span v-if="group.isOwner" class="m-owner-badge self">你发布的</span>
            <template v-else-if="loggedIn">
              <span
                v-if="starredCount(group) === 0"
                class="m-owner-badge quiet"
              >还没帮点</span>
              <span
                v-else-if="starredCount(group) >= group.cards.length"
                class="m-owner-badge done"
              >
                <AppIcon name="check" :size="11" />
                已全部帮点
              </span>
              <span v-else class="m-owner-badge active">
                已帮 {{ starredCount(group) }}/{{ group.cards.length }}
              </span>
            </template>
          </div>
          <p class="m-owner-note">{{ ownerNote(group) }}</p>
        </header>

        <div class="m-group-list">
          <article
            v-for="item in visibleCards(group)"
            :key="item.id"
            class="m-card"
            @click="handleCardClick($event, item)"
          >
            <div class="m-card-head">
              <div class="repo-mark" :class="repoTone(item.title)" aria-hidden="true">
                {{ repoInitial(item.title) }}
              </div>
              <div class="m-card-heading">
                <a
                  class="m-card-title"
                  :href="item.title"
                  :title="'查看项目详情：' + parseTitle(item.title)"
                  target="_blank"
                  rel="noopener noreferrer"
                  @click.exact.prevent="$emit('open-detail', item)"
                >
                  <span>{{
                    group.owner ? repoShortName(item.title) : parseTitle(item.title)
                  }}</span>
                  <AppIcon name="chevron-right" :size="14" />
                </a>
                <time class="m-card-time" :datetime="repoUpdatedAt(item)">
                  {{ repoTimeLabel(item) }}
                </time>
              </div>
            </div>

            <p class="m-card-desc" :class="{ 'is-empty': !hasDescription(item) }">
              {{ mainDescription(item) }}
            </p>
            <p v-if="officialDescription(item)" class="m-card-official-desc">
              <span class="official-tag">仓库简介</span>{{ officialDescription(item) }}
            </p>

            <div class="m-card-meta">
              <span v-if="item.repo?.language" class="meta-chip lang">
                <span class="lang-dot"></span>
                {{ item.repo.language }}
              </span>
              <span v-if="item.repo" class="meta-chip stat">
                <span class="platform-dot" :class="type.toLowerCase()"></span>
                {{ item.type || type }}
                <strong>{{ Number(item.repo.stars) || 0 }}</strong> Star
                <span class="meta-sep">·</span>
                <strong>{{ Number(item.repo.forks) || 0 }}</strong> Fork
              </span>
              <span class="meta-chip reward">
                <AppIcon name="star-filled" :size="13" />
                {{ myrepo ? '已收到帮点' : '本站帮点' }}
                <strong>{{ Number(item.starCount) || 0 }}</strong>
              </span>
              <span class="meta-chip fork-stat">
                <AppIcon name="fork" :size="12" />
                {{ myrepo ? '已收到 Fork' : '本站 Fork' }}
                <strong>{{ Number(item.forkCount) || 0 }}</strong>
              </span>
              <span v-if="!myrepo && !group.isOwner && item.starred" class="meta-chip count">
                <AppIcon name="check" :size="13" />
                你已帮点
              </span>
            </div>

            <div class="m-card-actions">
              <slot name="scope" :data="item" :group="group" />
            </div>
          </article>
        </div>

        <button
          v-if="canFold(group)"
          class="m-group-fold"
          :class="{ 'is-open': isExpanded(group) }"
          type="button"
          :aria-expanded="String(isExpanded(group))"
          @click="toggleGroup(group)"
        >
          <span class="m-fold-copy">
            <strong>
              {{ isExpanded(group) ? '收起，只看第一个仓库' : `展开其余 ${group.cards.length - 1} 个仓库` }}
            </strong>
            <small v-if="!isExpanded(group)">其余项目：{{ foldedNames(group) }}</small>
          </span>
          <span class="m-fold-icon" aria-hidden="true">
            <AppIcon name="chevron-down" :size="16" />
          </span>
        </button>
      </section>

      <div v-if="totalPage > 1" class="m-pager">
        <el-pagination
          background
          layout="prev, pager, next"
          v-model:current-page="page"
          :page-count="totalPage"
          :pager-count="5"
          @current-change="handleChange"
        />
      </div>
    </div>
  </template>
</template>

<script>
import bus from '@/lib/bus.js'
import { avatarUrl } from '@/lib/avatar.js'
import { isLogin } from '@/api/login'
import { getPastTimeString } from '@/utils/time'

export default {
  props: {
    data: {
      type: Array,
      default: () => [],
    },
    groups: {
      type: Array,
      default: () => [],
    },
    myrepo: {
      type: Boolean,
      required: true,
    },
    type: {
      type: String,
      required: true,
    },
    totalPage: {
      type: Number,
      required: true,
    },
    loading: {
      type: Boolean,
      default: false,
    },
    error: {
      type: String,
      default: '',
    },
    query: {
      type: String,
      default: '',
    },
  },
  emits: ['retry', 'clear-search', 'open-detail'],
  data() {
    return {
      page: 1,
      expandedGroups: {},
    }
  },
  computed: {
    loggedIn() {
      return isLogin(this.type)
    },
    displayGroups() {
      if (this.groups.length) return this.groups
      if (this.data.length) {
        return [{ owner: null, isOwner: false, cards: this.data }]
      }
      return []
    },
  },
  mounted() {
    bus.on('updateCard', this.updatePage)
  },
  beforeUnmount() {
    bus.off('updateCard', this.updatePage)
  },
  methods: {
    getPastTimeString,
    normalizeText(value) {
      return String(value || '')
        .toLowerCase()
        .replace(/[\s，。,.!?！？：:；;、"'“”‘’（）()\-—_]/g, '')
    },
    hasDescription(item) {
      return Boolean(
        String(item.context || '').trim() ||
          String(item.repo?.description || '').trim()
      )
    },
    mainDescription(item) {
      return (
        String(item.context || '').trim() ||
        String(item.repo?.description || '').trim() ||
        '作者还没有补充项目简介。'
      )
    },
    officialDescription(item) {
      const desc = String(item.repo?.description || '').trim()
      const context = String(item.context || '').trim()
      if (!desc || !context) return ''
      const a = this.normalizeText(desc)
      const b = this.normalizeText(context)
      if (!a || !b || a === b || a.includes(b) || b.includes(a)) return ''
      return desc
    },
    repoUpdatedAt(item) {
      return item.repo?.pushedAt || item.updatedAt
    },
    repoTimeLabel(item) {
      if (item.repo?.pushedAt) {
        return `更新于 ${getPastTimeString(item.repo.pushedAt)}`
      }
      return getPastTimeString(item.updatedAt)
    },
    updatePage(info) {
      if (info.page) {
        this.page = info.page
      }
    },
    parseTitle(str) {
      return String(str || '')
        .replace('https://github.com/', '')
        .replace('https://gitee.com/', '')
    },
    repoShortName(title) {
      const full = this.parseTitle(title)
      const parts = full.split('/').filter(Boolean)
      return parts.pop() || full
    },
    repoInitial(title) {
      const repo = this.parseTitle(title).split('/').filter(Boolean).pop() || '#'
      return repo.charAt(0).toUpperCase()
    },
    repoTone(title) {
      const text = this.parseTitle(title)
      let hash = 0
      for (let i = 0; i < text.length; i += 1) {
        hash = (hash * 31 + text.charCodeAt(i)) >>> 0
      }
      return `tone-${hash % 5}`
    },
    canFold(group) {
      return Boolean(
        !this.myrepo &&
          !this.query &&
          group.owner &&
          (group.cards || []).length > 2
      )
    },
    isExpanded(group) {
      return Boolean(this.expandedGroups[this.groupKey(group)])
    },
    visibleCards(group) {
      if (this.canFold(group) && !this.isExpanded(group)) {
        return group.cards.slice(0, 1)
      }
      return group.cards
    },
    foldedNames(group) {
      return (group.cards || [])
        .slice(1)
        .map((item) => this.repoShortName(item.title))
        .join(' · ')
    },
    toggleGroup(group) {
      const key = this.groupKey(group)
      this.expandedGroups = {
        ...this.expandedGroups,
        [key]: !this.expandedGroups[key],
      }
    },
    groupKey(group) {
      return group.owner ? group.owner.name : 'flat'
    },
    ownerInitial(name) {
      return (name || 'S').trim().charAt(0).toUpperCase()
    },
    starredCount(group) {
      return (group.cards || []).filter((card) => card.starred).length
    },
    ownerNote(group) {
      const total = (group.cards || []).length
      const helped = this.starredCount(group)
      if (group.isOwner) {
        return '这些是你发布的仓库；自己的项目不能自己帮点，按钮已置灰，点「分享给朋友」发给朋友来帮你点 Star 和 Fork。'
      }
      if (!this.loggedIn) {
        return '同一作者的项目放在一起，登录后可以帮点 Star，也可以 Fork 到自己账号。'
      }
      if (helped >= total) {
        return total === 1
          ? '这个仓库你已经帮点过了，谁帮过谁一目了然。'
          : `这 ${total} 个仓库你都帮点过了，谁帮过谁一目了然。`
      }
      if (helped > 0) {
        return `你已帮 TA 点亮 ${helped} 个，还有 ${total - helped} 个可以继续帮点。`
      }
      return '还没帮 TA 点过，挑一个仓库开始吧。'
    },
    avatarUrl,
    hideAvatar(event) {
      if (event && event.target) {
        event.target.style.display = 'none'
      }
    },
    handleChange(page) {
      bus.emit('updateCard', { page })
    },
    handleCardClick(event, item) {
      if (event && event.target && event.target.closest &&
          event.target.closest('a, button, input, textarea, select, [role="button"]')) {
        return
      }
      const selection = window.getSelection ? String(window.getSelection()).trim() : ''
      if (selection) return
      this.$emit('open-detail', item)
    },
  },
}
</script>

<style scoped>
.m-card-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.m-owner-group {
  overflow: hidden;
  border: 1px solid var(--sb-line);
  border-radius: 20px;
  background: var(--sb-surface);
  box-shadow: 0 1px 2px rgba(20, 33, 58, 0.04),
    0 10px 26px -14px rgba(20, 33, 58, 0.14);
}

.m-owner-group.is-flat {
  overflow: visible;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.m-owner-head {
  padding: 13px 15px 12px;
  border-bottom: 1px solid var(--sb-line);
  background: linear-gradient(
    180deg,
    rgba(236, 230, 217, 0.86) 0%,
    rgba(247, 243, 233, 0.52) 100%
  );
}

.m-owner-row {
  display: flex;
  align-items: center;
  gap: 9px;
}

.m-owner-avatar {
  position: relative;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 50%;
  background: linear-gradient(155deg, #213858 0%, var(--sb-navy) 100%);
  color: #ffffff;
  font-family: var(--sb-mono);
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
  box-shadow: 0 0 0 2px var(--sb-surface), 0 0 0 3px rgba(31, 63, 110, 0.14);
}

.m-owner-avatar-fallback {
  position: relative;
  z-index: 0;
}

.m-owner-avatar img {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: transparent;
}

.m-owner-main {
  min-width: 0;
  flex: 1;
}

.m-owner-name-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.m-owner-name {
  margin: 0;
  min-width: 0;
  overflow: hidden;
  color: var(--sb-ink);
  font-size: 15.5px;
  font-weight: 700;
  letter-spacing: 0.005em;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m-owner-count {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  flex-shrink: 0;
  border: 1px solid var(--sb-line);
  border-radius: 999px;
  background: rgba(253, 251, 245, 0.88);
  color: var(--sb-muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.m-owner-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 24px;
  padding: 0 8px;
  flex-shrink: 0;
  border: 1px solid transparent;
  border-radius: 7px;
  font-family: var(--sb-mono);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.m-owner-badge.active {
  border-color: #c8d2df;
  background: var(--sb-primary-soft);
  color: var(--sb-primary-ink);
}

.m-owner-badge.done {
  border-color: #bdd8cc;
  background: #e7f0ea;
  color: #2c6e57;
}

.m-owner-badge.quiet {
  border-color: var(--sb-line);
  background: #f5f0e6;
  color: var(--sb-faint);
}

.m-owner-badge.self {
  border-color: #f5dfb5;
  background: var(--sb-star-soft);
  color: var(--sb-star-ink);
}

.m-owner-note {
  margin: 7px 0 0;
  color: var(--sb-muted);
  font-size: 12.5px;
  line-height: 1.6;
}

.m-group-list {
  display: flex;
  flex-direction: column;
}

.m-owner-group.is-flat .m-group-list {
  gap: 12px;
}

.m-card {
  padding: 16px;
  border: 1px solid var(--sb-line);
  border-radius: 20px;
  background: var(--sb-surface);
  box-shadow: 0 1px 2px rgba(20, 33, 58, 0.04),
    0 10px 26px -14px rgba(20, 33, 58, 0.14);
  cursor: pointer;
  transition: background 0.16s ease;
}

.m-card:active {
  background: var(--sb-surface-muted);
}

.m-owner-group:not(.is-flat) .m-card {
  padding: 15px 16px;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.m-owner-group:not(.is-flat) .m-card + .m-card {
  border-top: 1px solid var(--sb-line);
}

.m-card-head {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.m-card-head .repo-mark {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  font-size: 14px;
}

.m-card-heading {
  min-width: 0;
  flex: 1;
}

.m-card-title {
  display: flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
  color: var(--sb-ink);
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.005em;
  line-height: 1.42;
}

.m-card-title span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m-card-title .app-icon {
  flex-shrink: 0;
  color: var(--sb-faint);
}

.m-card-time {
  display: block;
  margin-top: 3px;
  color: var(--sb-faint);
  font-size: 12px;
  line-height: 1.4;
}

.m-card-desc {
  display: -webkit-box;
  margin: 12px 0 0;
  overflow: hidden;
  color: var(--sb-text);
  font-size: 14.2px;
  line-height: 1.7;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
}

.m-card-desc.is-empty {
  color: var(--sb-faint);
}

.m-card-official-desc {
  display: -webkit-box;
  margin: 7px 0 0;
  overflow: hidden;
  color: var(--sb-muted);
  font-size: 13px;
  line-height: 1.65;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.official-tag {
  display: inline-flex;
  align-items: center;
  height: 21px;
  margin-right: 6px;
  padding: 0 7px;
  border-radius: 6px;
  background: #ede7db;
  color: var(--sb-text);
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  vertical-align: 1px;
}

.m-card-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  margin-top: 11px;
}

.m-card-meta .meta-chip {
  height: 27px;
  padding: 0 9px;
  font-size: 12px;
}

.lang-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--sb-primary);
}

.meta-sep {
  color: var(--sb-faint);
  margin: 0 1px;
}

.meta-chip.stat {
  background: var(--sb-surface);
}

.meta-chip.fork-stat .app-icon {
  color: var(--sb-muted);
}

.m-card-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 14px;
}

.m-card-actions :deep(.sb-btn) {
  width: 100%;
  min-width: 0;
  height: 44px;
  border-radius: 12px;
  font-size: 14px;
}

.m-pager {
  display: flex;
  justify-content: center;
  padding-top: 4px;
}

.m-empty {
  padding: 46px 22px 48px;
  border: 1px solid var(--sb-line);
  border-radius: 18px;
  background: var(--sb-surface);
  box-shadow: var(--sb-shadow-sm);
  text-align: center;
}

.empty-icon {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  margin: 0 auto 13px;
  border: 1px solid #ead6ae;
  border-radius: 15px;
  background: linear-gradient(180deg, #fffaf0 0%, #f7e6c6 100%);
  color: var(--sb-star-ink);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.m-empty h3 {
  margin: 0;
  color: var(--sb-ink);
  font-size: 16px;
  font-weight: 700;
}

.m-empty p {
  margin: 7px auto 0;
  max-width: 280px;
  color: var(--sb-muted);
  font-size: 13.5px;
  line-height: 1.7;
}

.retry-btn {
  margin-top: 16px;
}

/* Skeleton */
.m-skeleton-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.m-sk-mark {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 11px;
}

.m-skeleton-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.m-sk-title {
  width: 56%;
  height: 13px;
}

.m-sk-sub {
  width: 32%;
  height: 10px;
}

.m-sk-desc {
  width: 100%;
  height: 11px;
  margin-bottom: 8px;
}

.m-sk-desc.short {
  width: 64%;
}

.m-skeleton-chips {
  display: flex;
  gap: 8px;
  margin: 4px 0 14px;
}

.m-sk-chip {
  width: 90px;
  height: 24px;
  border-radius: 8px;
}

.m-sk-btn {
  width: 100%;
  height: 42px;
  border-radius: 12px;
}

/* ===== 子夜星图主题：手机端暖纸星笺卡片 ===== */
.m-card-list {
  gap: 14px;
}

.m-owner-group {
  border: 1px solid rgba(255, 247, 230, 0.68);
  border-radius: 22px;
  background: linear-gradient(180deg, var(--sb-surface-strong) 0%, var(--sb-surface) 48%, #f9f1e1 100%);
  box-shadow: var(--sb-shadow-card);
}

.m-owner-head {
  padding: 15px 17px 14px;
  border-bottom-color: var(--sb-line);
  background:
    radial-gradient(220px 110px at 96% 0%, rgba(243, 181, 74, 0.22), transparent 74%),
    linear-gradient(100deg, #f2e6cf 0%, #fbf3e3 58%, #fffaf0 100%);
}

.m-owner-avatar {
  width: 40px;
  height: 40px;
  background: linear-gradient(145deg, #2e6d9f 0%, #0d233d 100%);
  box-shadow: 0 0 0 2px var(--sb-surface-strong), 0 0 0 3px rgba(217, 143, 30, 0.58),
    0 6px 14px -8px rgba(8, 20, 38, 0.5);
}

.m-owner-name {
  color: var(--sb-ink);
  font-family: var(--sb-font-serif-cn);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.015em;
}

.m-owner-count {
  border-color: #e3d0ae;
  background: rgba(255, 251, 242, 0.86);
  color: var(--sb-star-ink);
  font-weight: 650;
}

.m-owner-badge {
  border-radius: 999px;
}

.m-owner-note {
  margin-top: 8px;
  color: var(--sb-muted);
}

.m-card {
  border: 1px solid rgba(255, 247, 230, 0.68);
  border-radius: 22px;
  background: linear-gradient(180deg, var(--sb-surface-strong) 0%, var(--sb-surface) 56%, #f9f1e1 100%);
  box-shadow: var(--sb-shadow-card);
}

.m-owner-group:not(.is-flat) .m-card {
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.m-owner-group:not(.is-flat) .m-card + .m-card {
  border-top: 1px solid var(--sb-line);
}

.m-card:active {
  background: linear-gradient(180deg, #fbf3e3 0%, #f4e8d2 100%);
}

.m-owner-group:not(.is-flat) .m-card:active {
  background: rgba(243, 181, 74, 0.08);
}

.m-card-head {
  gap: 12px;
}

.m-card-head .repo-mark {
  width: 43px;
  height: 43px;
  border-radius: 13px;
  font-size: 15px;
}

.m-card-title {
  color: var(--sb-ink);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.005em;
}

.m-card-title .app-icon {
  color: var(--sb-brass-line);
}

.m-card-desc {
  margin-top: 13px;
  color: var(--sb-text);
  font-size: 14.5px;
  line-height: 1.72;
}

.m-card-official-desc {
  margin-top: 8px;
}

.official-tag {
  height: 22px;
  margin-right: 7px;
  border: 1px solid #e2d3b9;
  border-radius: 7px;
  background: #f1e7d3;
  color: #625c50;
}

.m-card-meta {
  gap: 8px;
  margin-top: 12px;
}

.m-card-actions {
  gap: 9px;
  margin-top: 15px;
}

.m-empty {
  border-color: rgba(255, 247, 230, 0.68);
  border-radius: 20px;
  background: linear-gradient(180deg, var(--sb-surface-strong) 0%, var(--sb-surface) 100%);
  box-shadow: var(--sb-shadow-card);
}

/* 纸面顶部细高光：让星笺像有一层薄蜡 */
.owner-group {
  position: relative;
}

.owner-group::before {
  content: "";
  position: absolute;
  top: 0;
  right: 24px;
  left: 24px;
  z-index: 2;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.95) 30%, rgba(255, 239, 202, 0.85) 52%, rgba(255, 255, 255, 0.9) 72%, transparent);
  pointer-events: none;
}

/* ===== 手机端同作者折叠：默认首卡 + 暖金展开条 ===== */
.m-group-fold {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 52px;
  margin: 0;
  padding: 12px 16px 13px;
  border: 0;
  border-top: 1px solid rgba(16, 33, 58, 0.1);
  background: linear-gradient(180deg, rgba(255, 250, 240, 0.45) 0%, rgba(247, 234, 208, 0.74) 100%);
  color: var(--sb-ink);
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.m-fold-copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.m-fold-copy strong {
  color: var(--sb-star-ink);
  font-size: 13.5px;
  font-weight: 750;
  line-height: 1.45;
}

.m-fold-copy small {
  display: -webkit-box;
  overflow: hidden;
  color: var(--sb-muted);
  font-size: 11.5px;
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.m-fold-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border: 1px solid #e6d2a8;
  border-radius: 999px;
  background: #fff8ea;
  color: var(--sb-star-ink);
  transition: transform 0.22s ease;
}

.m-group-fold:active .m-fold-icon {
  background: #fff1d4;
}

.m-group-fold.is-open .m-fold-icon {
  transform: rotate(180deg);
}

@media (prefers-reduced-motion: reduce) {
  .m-fold-icon {
    transition: none;
  }
}
</style>
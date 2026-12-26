<template>
  <div v-if="loading" class="repo-panel skeleton-panel" aria-hidden="true">
    <div v-for="n in 3" :key="n" class="skeleton-row">
      <div class="sk-block sk-mark"></div>
      <div class="skeleton-lines">
        <div class="sk-block sk-title"></div>
        <div class="sk-block sk-desc"></div>
        <div class="sk-block sk-meta"></div>
      </div>
    </div>
  </div>

  <div v-else-if="error" class="repo-panel">
    <div class="empty-state">
      <div class="empty-icon error-icon">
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
  </div>

  <template v-else>
    <div v-if="!displayGroups.length" class="repo-panel">
      <div class="empty-state">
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
              ? '发布第一个仓库，让社区里的伙伴来帮点 Star。'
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
    </div>

    <div v-else class="owner-groups" :class="{ 'is-flat': !groups.length }">
      <section
        v-for="group in displayGroups"
        :key="groupKey(group)"
        class="owner-group"
        :class="{ 'is-flat': !group.owner }"
      >
        <header v-if="group.owner" class="owner-head">
          <div class="owner-avatar" aria-hidden="true">
            <span class="owner-avatar-fallback">{{ ownerInitial(group.owner.name) }}</span>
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

          <div class="owner-info">
            <div class="owner-title-row">
              <h2 class="owner-name">{{ group.owner.name }}</h2>
              <span class="owner-count">{{ group.cards.length }} 个仓库</span>

              <span v-if="group.isOwner" class="owner-badge self">你发布的</span>
              <template v-else-if="loggedIn">
                <span
                  v-if="starredCount(group) === 0"
                  class="owner-badge quiet"
                >还没帮点</span>
                <span
                  v-else-if="starredCount(group) >= group.cards.length"
                  class="owner-badge done"
                >
                  <AppIcon name="check" :size="12" />
                  已全部帮点
                </span>
                <span v-else class="owner-badge active">
                  你已帮点 {{ starredCount(group) }} / {{ group.cards.length }}
                </span>
              </template>
            </div>
            <p class="owner-note">{{ ownerNote(group) }}</p>
          </div>
        </header>

        <div class="repo-list">
          <article
            v-for="item in visibleCards(group)"
            :key="item.id"
            class="repo-row"
            @click="handleCardClick($event, item)"
          >
            <div class="repo-mark" :class="repoTone(item.title)" aria-hidden="true">
              {{ repoInitial(item.title) }}
            </div>

            <div class="repo-body">
              <div class="repo-title-row">
                <a
                  class="repo-title"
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
                <time class="repo-time" :datetime="repoUpdatedAt(item)">
                  {{ repoTimeLabel(item) }}
                </time>
              </div>

              <p class="repo-desc" :class="{ 'is-empty': !hasDescription(item) }">
                {{ mainDescription(item) }}
              </p>
              <p v-if="officialDescription(item)" class="repo-official-desc">
                <span class="official-tag">仓库简介</span>{{ officialDescription(item) }}
              </p>

              <div class="repo-meta">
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
                <span v-if="!myrepo && !(group.isOwner) && item.starred" class="meta-chip count">
                  <AppIcon name="check" :size="13" />
                  你已帮点
                </span>
              </div>

              <div class="repo-actions">
                <slot name="scope" :data="item" :group="group" />
              </div>
            </div>
          </article>
        </div>

        <button
          v-if="canFold(group)"
          class="group-fold-toggle"
          :class="{ 'is-open': isExpanded(group) }"
          type="button"
          :aria-expanded="String(isExpanded(group))"
          @click="toggleGroup(group)"
        >
          <span class="fold-copy">
            <strong>
              {{ isExpanded(group) ? '收起，只看第一个仓库' : `展开其余 ${group.cards.length - 1} 个仓库` }}
            </strong>
            <small v-if="!isExpanded(group)">同一个作者的其余项目：{{ foldedNames(group) }}</small>
          </span>
          <span class="fold-icon" aria-hidden="true">
            <AppIcon name="chevron-down" :size="16" />
          </span>
        </button>
      </section>

      <div v-if="totalPage > 1" class="pager-row">
        <el-pagination
          background
          layout="prev, pager, next"
          v-model:current-page="page"
          :page-count="totalPage"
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
.owner-groups {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.owner-group {
  overflow: hidden;
  border: 1px solid var(--sb-line);
  border-radius: var(--sb-radius-lg);
  background: var(--sb-surface);
  box-shadow: var(--sb-shadow-card);
}

.repo-panel {
  overflow: hidden;
  border: 1px solid var(--sb-line);
  border-radius: var(--sb-radius-lg);
  background: var(--sb-surface);
  box-shadow: var(--sb-shadow-card);
}

.owner-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 22px;
  border-bottom: 1px solid var(--sb-line);
  background: radial-gradient(
      240px 110px at 96% 0%,
      rgba(201, 155, 78, 0.1),
      transparent 72%
    ),
    linear-gradient(
      90deg,
      rgba(236, 230, 217, 0.9) 0%,
      rgba(247, 243, 233, 0.62) 58%,
      rgba(253, 251, 245, 0.94) 100%
    );
}

.owner-avatar {
  position: relative;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 50%;
  background: linear-gradient(155deg, #213858 0%, var(--sb-navy) 100%);
  color: #ffffff;
  font-family: var(--sb-mono);
  font-size: 15px;
  font-weight: 700;
  line-height: 1;
  box-shadow: 0 0 0 2px var(--sb-surface), 0 0 0 3px rgba(31, 63, 110, 0.14);
}

.owner-avatar-fallback {
  position: relative;
  z-index: 0;
}

.owner-avatar img {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: transparent;
}

.owner-info {
  min-width: 0;
  flex: 1;
}

.owner-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.owner-name {
  margin: 0;
  color: var(--sb-ink);
  font-size: 16.5px;
  font-weight: 700;
  letter-spacing: 0.005em;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.owner-count {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 9px;
  border: 1px solid var(--sb-line);
  border-radius: 999px;
  background: rgba(253, 251, 245, 0.86);
  color: var(--sb-muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.owner-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: 7px;
  font-family: var(--sb-mono);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.owner-badge.active {
  border-color: #c8d2df;
  background: var(--sb-primary-soft);
  color: var(--sb-primary-ink);
}

.owner-badge.done {
  border-color: #bdd8cc;
  background: #e7f0ea;
  color: #2c6e57;
}

.owner-badge.quiet {
  border-color: var(--sb-line);
  background: #f5f0e6;
  color: var(--sb-faint);
}

.owner-badge.self {
  border-color: #f5dfb5;
  background: var(--sb-star-soft);
  color: var(--sb-star-ink);
}

.owner-note {
  margin: 5px 0 0;
  color: var(--sb-muted);
  font-size: 13px;
  line-height: 1.6;
}

.repo-row {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  align-items: start;
  gap: 14px;
  padding: 21px 22px;
  cursor: pointer;
  transition: background 0.18s ease;
}

.repo-row:active {
  background: var(--sb-surface-muted);
}

.repo-row + .repo-row {
  border-top: 1px solid var(--sb-line);
}

.repo-row:hover {
  background: linear-gradient(
    90deg,
    rgba(31, 63, 110, 0.052) 0%,
    rgba(31, 63, 110, 0.016) 55%,
    rgba(31, 63, 110, 0) 100%
  );
}

.repo-row:hover .repo-mark {
  transform: translateY(-1px);
  box-shadow: 0 6px 14px -10px rgba(20, 33, 58, 0.35);
}

.repo-body {
  min-width: 0;
}

.repo-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.repo-title {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  color: var(--sb-ink);
  font-size: 16.5px;
  font-weight: 650;
  letter-spacing: -0.005em;
  line-height: 1.42;
  transition: color 0.18s ease;
}

.repo-title span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.repo-title .app-icon {
  color: var(--sb-faint);
  opacity: 0.7;
  transition: color 0.18s ease, transform 0.18s ease;
}

.repo-title:hover {
  color: var(--sb-primary);
}

.repo-title:hover .app-icon {
  color: var(--sb-primary);
  transform: translateX(2px);
}

.repo-time {
  margin-left: auto;
  flex-shrink: 0;
  color: var(--sb-faint);
  font-family: var(--sb-mono);
  font-size: 12px;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.repo-desc {
  display: -webkit-box;
  margin: 8px 0 0;
  overflow: hidden;
  color: var(--sb-text);
  font-size: 14.2px;
  line-height: 1.7;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.repo-desc.is-empty {
  color: var(--sb-faint);
}

.repo-official-desc {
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

.repo-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  margin-top: 11px;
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

.meta-chip.fork-stat .app-icon {
  color: var(--sb-muted);
}

.meta-chip.stat {
  background: var(--sb-surface);
}

.repo-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 13px;
}

.repo-actions :deep(.sb-btn) {
  height: 40px;
}

.pager-row {
  display: flex;
  justify-content: center;
  padding: 8px 16px;
  border: 1px solid var(--sb-line);
  border-radius: 16px;
  background: rgba(253, 251, 245, 0.86);
  box-shadow: var(--sb-shadow-sm);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 58px 24px 62px;
  text-align: center;
}

.empty-icon {
  display: grid;
  place-items: center;
  width: 54px;
  height: 54px;
  margin-bottom: 14px;
  border: 1px solid #ead6ae;
  border-radius: 16px;
  background: linear-gradient(180deg, #fffaf0 0%, #f7e6c6 100%);
  color: var(--sb-star-ink);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.empty-state h3 {
  margin: 0;
  color: var(--sb-ink);
  font-size: 16px;
  font-weight: 700;
}

.empty-state h3 {
  font-size: 17px;
}

.empty-state p {
  max-width: 360px;
  margin: 7px 0 0;
  color: var(--sb-muted);
  font-size: 13.5px;
  line-height: 1.7;
}

.error-icon {
  border-color: #f3dfd8;
  background: #fdf4f1;
  color: #b4543a;
}

.retry-btn {
  margin-top: 16px;
}

/* Skeleton */
.skeleton-panel {
  padding: 0;
}

.skeleton-row {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  align-items: center;
  gap: 14px;
  padding: 22px 22px;
}

.skeleton-row + .skeleton-row {
  border-top: 1px solid var(--sb-line);
}

.sk-mark {
  width: 44px;
  height: 44px;
  border-radius: 13px;
}

.skeleton-lines {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.sk-title {
  width: 38%;
  height: 14px;
}

.sk-desc {
  width: 78%;
  height: 12px;
}

.sk-meta {
  width: 46%;
  height: 22px;
  border-radius: 8px;
}

.sk-btn {
  width: 100%;
  height: 36px;
  border-radius: 11px;
}

@media (max-width: 760px) {
  .owner-head {
    padding: 14px 16px;
    gap: 10px;
  }

  .owner-avatar {
    width: 36px;
    height: 36px;
    font-size: 14px;
  }

  .owner-note {
    font-size: 12px;
  }

  .repo-row,
  .skeleton-row {
    grid-template-columns: 38px minmax(0, 1fr);
  }

  .repo-row .repo-mark {
    width: 38px;
    height: 38px;
    border-radius: 11px;
    font-size: 14px;
  }

  .sk-mark {
    width: 38px;
    height: 38px;
  }

  .sk-btn {
    display: none;
  }
}

/* ===== 子夜星图主题：暖纸星笺卡片 ===== */
.owner-groups {
  gap: 20px;
}

.owner-group,
.repo-panel {
  position: relative;
  border: 1px solid rgba(255, 247, 230, 0.68);
  border-radius: 20px;
  background: linear-gradient(180deg, var(--sb-surface-strong) 0%, var(--sb-surface) 48%, #f9f1e1 100%);
  box-shadow: var(--sb-shadow-card);
  transition: transform 0.24s ease, box-shadow 0.24s ease, border-color 0.24s ease;
}

.owner-group:hover {
  transform: translateY(-3px);
  border-color: rgba(243, 181, 74, 0.62);
  box-shadow:
    0 3px 6px rgba(2, 10, 20, 0.2),
    0 28px 52px -18px rgba(2, 10, 20, 0.5),
    0 58px 88px -44px rgba(0, 8, 18, 0.62);
}

.owner-head {
  padding: 18px 24px;
  border-bottom: 1px solid var(--sb-line);
  background:
    radial-gradient(260px 120px at 96% 0%, rgba(243, 181, 74, 0.22), transparent 74%),
    radial-gradient(220px 120px at 0% 100%, rgba(95, 214, 197, 0.07), transparent 72%),
    linear-gradient(100deg, #f2e6cf 0%, #fbf3e3 58%, #fffaf0 100%);
}

.owner-avatar {
  width: 44px;
  height: 44px;
  background: linear-gradient(145deg, #2e6d9f 0%, #0d233d 100%);
  box-shadow: 0 0 0 2px var(--sb-surface-strong), 0 0 0 3px rgba(217, 143, 30, 0.58),
    0 8px 16px -10px rgba(8, 20, 38, 0.5);
}

.owner-name {
  color: var(--sb-ink);
  font-family: var(--sb-font-serif-cn);
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.015em;
}

.owner-count {
  border-color: #e3d0ae;
  background: rgba(255, 251, 242, 0.86);
  color: var(--sb-star-ink);
  font-weight: 650;
}

.owner-badge {
  border-radius: 999px;
}

.repo-row {
  grid-template-columns: 48px minmax(0, 1fr);
  gap: 16px;
  padding: 23px 24px;
  transition: background 0.22s ease;
}

.repo-row:hover {
  background: linear-gradient(
    90deg,
    rgba(243, 181, 74, 0.1) 0%,
    rgba(29, 79, 134, 0.045) 42%,
    rgba(255, 255, 255, 0) 100%
  );
}

.repo-row:hover .repo-mark {
  transform: translateY(-2px) rotate(-2deg);
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.26) inset,
    0 14px 22px -12px rgba(10, 25, 44, 0.75);
}

.repo-row .repo-mark {
  width: 48px;
  height: 48px;
}

.repo-title {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.005em;
}

.repo-title .app-icon {
  color: var(--sb-brass-line);
  opacity: 0.85;
}

.repo-title:hover {
  color: var(--sb-primary);
}

.repo-title:hover .app-icon {
  color: var(--sb-star);
}

.repo-desc {
  margin-top: 9px;
  color: var(--sb-text);
  font-size: 14.5px;
  line-height: 1.72;
}

.repo-official-desc {
  margin-top: 8px;
  color: var(--sb-muted);
  font-size: 13.2px;
}

.official-tag {
  height: 22px;
  margin-right: 7px;
  border: 1px solid #e2d3b9;
  border-radius: 7px;
  background: #f1e7d3;
  color: #625c50;
}

.repo-meta {
  gap: 8px;
  margin-top: 13px;
}

.repo-actions {
  gap: 9px;
  margin-top: 15px;
}

.pager-row {
  border-color: rgba(255, 247, 230, 0.55);
  border-radius: 18px;
  background: rgba(255, 250, 240, 0.95);
  box-shadow: var(--sb-shadow-sm);
}

@media (max-width: 640px) {
  .owner-head {
    padding: 15px 17px;
  }
  .repo-row {
    grid-template-columns: 42px minmax(0, 1fr);
    gap: 12px;
    padding: 18px 17px;
  }
  .repo-row .repo-mark {
    width: 42px;
    height: 42px;
    border-radius: 13px;
    font-size: 15px;
  }
  .repo-title {
    font-size: 16.5px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .owner-group,
  .repo-row,
  .repo-mark {
    transition: none;
  }
  .owner-group:hover {
    transform: none;
  }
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

/* ===== 同作者多仓库折叠：默认只展开第一个，其余收进暖金展开条 ===== */
.group-fold-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  margin: 0;
  padding: 13px 24px 14px;
  border: 0;
  border-top: 1px solid rgba(16, 33, 58, 0.1);
  background: linear-gradient(180deg, rgba(255, 250, 240, 0.45) 0%, rgba(247, 234, 208, 0.72) 100%);
  color: var(--sb-ink);
  text-align: left;
  cursor: pointer;
  transition: background 0.2s ease;
}

.group-fold-toggle:hover {
  background: linear-gradient(180deg, #fffaf0 0%, #f8e8c8 100%);
}

.fold-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.fold-copy strong {
  color: var(--sb-star-ink);
  font-size: 13.5px;
  font-weight: 750;
  line-height: 1.4;
}

.fold-copy small {
  overflow: hidden;
  color: var(--sb-muted);
  font-size: 12px;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fold-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border: 1px solid #e6d2a8;
  border-radius: 999px;
  background: #fff8ea;
  color: var(--sb-star-ink);
  transition: transform 0.22s ease, background 0.2s ease;
}

.group-fold-toggle:hover .fold-icon {
  background: #fff1d4;
}

.group-fold-toggle.is-open .fold-icon {
  transform: rotate(180deg);
}

@media (prefers-reduced-motion: reduce) {
  .fold-icon {
    transition: none;
  }
}
</style>
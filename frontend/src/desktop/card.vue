<template>
  <div v-if="loading" class="repo-panel skeleton-panel" aria-hidden="true">
    <div v-for="n in 3" :key="n" class="skeleton-row">
      <div class="sk-block sk-mark"></div>
      <div class="skeleton-lines">
        <div class="sk-block sk-title"></div>
        <div class="sk-block sk-desc"></div>
        <div class="sk-block sk-meta"></div>
      </div>
      <div class="sk-block sk-btn"></div>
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

  <div v-else class="repo-panel">
    <template v-if="data.length">
      <article v-for="item in data" :key="item.id" class="repo-row">
        <div class="repo-mark" :class="repoTone(item.title)" aria-hidden="true">
          {{ repoInitial(item.title) }}
        </div>

        <div class="repo-body">
          <div class="repo-title-row">
            <a
              class="repo-title"
              :href="item.title"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{{ parseTitle(item.title) }}</span>
              <AppIcon name="arrow-up-right" :size="14" />
            </a>
            <time class="repo-time">{{ getPastTimeString(item.updatedAt) }}</time>
          </div>

          <p class="repo-desc" :class="{ 'is-empty': !item.context }">
            {{ item.context || '作者还没有补充项目简介。' }}
          </p>

          <div class="repo-meta">
            <span class="meta-chip reward">
              <AppIcon name="star-filled" :size="13" />
              {{ myrepo ? '已收到帮点' : '已获帮点' }}
              <strong>{{ Number(item.starCount) || 0 }}</strong>
            </span>
            <span v-if="!myrepo && item.starred" class="meta-chip count">
              <AppIcon name="check" :size="13" />
              你已帮点
            </span>
          </div>
        </div>

        <div class="repo-action">
          <slot name="scope" :data="item" />
        </div>
      </article>

      <div v-if="totalPage > 1" class="pager-row">
        <el-pagination
          background
          layout="prev, pager, next"
          v-model:current-page="page"
          :page-count="totalPage"
          @current-change="handleChange"
        />
      </div>
    </template>

    <div v-else class="empty-state">
      <div class="empty-icon">
        <AppIcon :name="myrepo ? 'repo' : 'compass'" :size="24" />
      </div>
      <h3>{{ myrepo ? '还没有发布过仓库' : '这里暂时安静' }}</h3>
      <p>
        {{
          myrepo
            ? '发布第一个仓库，让社区里的伙伴来帮点 Star。'
            : '发现页还没有仓库，不如先发布第一个。'
        }}
      </p>
    </div>
  </div>
</template>

<script>
import bus from '@/lib/bus.js'
import { getPastTimeString } from '@/utils/time'

export default {
  props: {
    data: {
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
  },
  emits: ['retry'],
  data() {
    return {
      page: 1,
    }
  },
  mounted() {
    bus.on('updateCard', this.updatePage)
  },
  beforeUnmount() {
    bus.off('updateCard', this.updatePage)
  },
  methods: {
    getPastTimeString,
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
    handleChange(page) {
      bus.emit('updateCard', { page })
    },
  },
}
</script>

<style scoped>
.repo-panel {
  overflow: hidden;
  border: 1px solid var(--sb-line);
  border-radius: var(--sb-radius-lg);
  background: var(--sb-surface);
  box-shadow: var(--sb-shadow-card);
}

.repo-row {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 20px 22px;
  transition: background 0.18s ease;
}

.repo-row + .repo-row {
  border-top: 1px solid var(--sb-line);
}

.repo-row:hover {
  background: linear-gradient(
    90deg,
    rgba(43, 85, 230, 0.045) 0%,
    rgba(43, 85, 230, 0.012) 55%,
    rgba(43, 85, 230, 0) 100%
  );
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
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.01em;
  line-height: 1.4;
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
  transform: translate(1px, -1px);
}

.repo-time {
  margin-left: auto;
  flex-shrink: 0;
  color: var(--sb-faint);
  font-family: var(--sb-mono);
  font-size: 11px;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.repo-desc {
  display: -webkit-box;
  margin: 6px 0 12px;
  overflow: hidden;
  color: var(--sb-muted);
  font-size: 13.5px;
  line-height: 1.65;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.repo-desc.is-empty {
  color: var(--sb-faint);
}

.repo-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.repo-action {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-shrink: 0;
}

.pager-row {
  display: flex;
  justify-content: center;
  padding: 13px 16px;
  border-top: 1px solid var(--sb-line);
  background: #fafbfe;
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
  border: 1px solid #d9e3ff;
  border-radius: 16px;
  background: var(--sb-primary-soft);
  color: var(--sb-primary);
}

.empty-state h3 {
  margin: 0;
  color: var(--sb-ink);
  font-size: 16px;
  font-weight: 700;
}

.empty-state p {
  max-width: 340px;
  margin: 6px 0 0;
  color: var(--sb-muted);
  font-size: 13px;
  line-height: 1.65;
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
  grid-template-columns: 44px minmax(0, 1fr) 116px;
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

  .repo-action {
    grid-column: 2;
    justify-content: flex-start;
  }

  .sk-mark {
    width: 38px;
    height: 38px;
  }

  .sk-btn {
    display: none;
  }
}
</style>
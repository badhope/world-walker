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

  <div v-else class="m-card-list">
    <article v-for="item in data" :key="item.id" class="m-card">
      <div class="m-card-head">
        <div class="repo-mark" :class="repoTone(item.title)" aria-hidden="true">
          {{ repoInitial(item.title) }}
        </div>
        <div class="m-card-heading">
          <a
            class="m-card-title"
            :href="item.title"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>{{ parseTitle(item.title) }}</span>
            <AppIcon name="arrow-up-right" :size="13" />
          </a>
          <time class="m-card-time">{{ getPastTimeString(item.updatedAt) }}</time>
        </div>
      </div>

      <p class="m-card-desc" :class="{ 'is-empty': !item.context }">
        {{ item.context || '作者还没有补充项目简介。' }}
      </p>

      <div class="m-card-meta">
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

      <div class="m-card-actions">
        <slot name="scope" :data="item" />
      </div>
    </article>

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

  <div v-if="!data.length" class="m-empty">
    <div class="empty-icon">
      <AppIcon :name="myrepo ? 'repo' : 'compass'" :size="24" />
    </div>
    <h3>{{ myrepo ? '还没有发布过仓库' : '这里暂时安静' }}</h3>
    <p>
      {{
        myrepo
          ? '点击右下角的「发布仓库」，让社区里的伙伴来帮点 Star。'
          : '发现页还没有仓库，不如先发布第一个。'
      }}
    </p>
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
.m-card-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.m-card {
  padding: 16px;
  border: 1px solid var(--sb-line);
  border-radius: 20px;
  background: var(--sb-surface);
  box-shadow: 0 1px 2px rgba(12, 23, 52, 0.04),
    0 10px 26px -14px rgba(12, 23, 52, 0.14);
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
  font-size: 15.5px;
  font-weight: 650;
  letter-spacing: -0.01em;
  line-height: 1.4;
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
  margin-top: 2px;
  color: var(--sb-faint);
  font-size: 11.5px;
  line-height: 1.4;
}

.m-card-desc {
  display: -webkit-box;
  margin: 12px 0 12px;
  overflow: hidden;
  color: var(--sb-muted);
  font-size: 13.5px;
  line-height: 1.65;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.m-card-desc.is-empty {
  color: var(--sb-faint);
}

.m-card-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.m-card-meta .meta-chip {
  height: 25px;
  padding: 0 8px;
  font-size: 11.5px;
}

.m-card-actions {
  display: flex;
  gap: 8px;
  margin-top: 14px;
}

.m-card-actions :deep(.sb-btn) {
  flex: 1;
  min-width: 0;
  height: 42px;
  border-radius: 12px;
  font-size: 13.5px;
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
  border: 1px solid var(--sb-line);
  border-radius: 15px;
  background: var(--sb-surface-muted);
  color: var(--sb-muted);
}

.m-empty h3 {
  margin: 0;
  color: var(--sb-ink);
  font-size: 16px;
  font-weight: 700;
}

.m-empty p {
  margin: 6px auto 0;
  max-width: 260px;
  color: var(--sb-muted);
  font-size: 13px;
  line-height: 1.65;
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
</style>
<template>
  <el-dialog
    v-model="visible"
    class="sb-dialog activity-dialog"
    width="min(620px, 92vw)"
    align-center
    append-to-body
    :show-close="false"
  >
    <template #header>
      <div class="dialog-head">
        <div>
          <span class="dialog-kicker">MY MUTUAL AID</span>
          <h2 class="dialog-title">我的互助记录</h2>
        </div>
        <button
          class="dialog-close"
          type="button"
          aria-label="关闭我的互助记录"
          @click="visible = false"
        >
          <AppIcon name="x" :size="17" />
        </button>
      </div>
    </template>

    <div class="activity-body">
      <div class="activity-tabs" role="tablist" aria-label="互助记录类型">
        <button
          class="activity-tab"
          :class="{ active: activeTab === 'stars' }"
          type="button"
          role="tab"
          :aria-selected="activeTab === 'stars'"
          @click="activeTab = 'stars'"
        >
          <AppIcon name="star-filled" :size="14" />
          我帮过的 Star
          <span class="activity-count">{{ stars.length }}</span>
        </button>
        <button
          class="activity-tab"
          :class="{ active: activeTab === 'forks' }"
          type="button"
          role="tab"
          :aria-selected="activeTab === 'forks'"
          @click="activeTab = 'forks'"
        >
          <AppIcon name="fork" :size="14" />
          我 Fork 的仓库
          <span class="activity-count">{{ forks.length }}</span>
        </button>
      </div>

      <p class="activity-lead">
        这里记录你在星桥真实完成的 Star 与 Fork；帮过你的人，会出现在「回赞提醒」里等你回 Star。
      </p>

      <p v-if="loading" class="activity-state">正在翻阅你的互助记录…</p>
      <div v-else-if="error" class="activity-state is-error">
        <p>{{ error }}</p>
        <button class="sb-btn sb-btn-ghost sb-btn-sm" type="button" @click="load">
          重新加载
        </button>
      </div>

      <div v-else-if="!currentItems.length" class="activity-empty">
        <span class="activity-empty-icon">
          <AppIcon :name="activeTab === 'stars' ? 'star' : 'fork'" :size="24" />
        </span>
        <h3>{{ emptyTitle }}</h3>
        <p>{{ emptyDesc }}</p>
        <button class="sb-btn sb-btn-primary sb-btn-sm" type="button" @click="goBrowse">
          去项目广场看看
          <AppIcon name="arrow-up-right" :size="14" />
        </button>
      </div>

      <ul v-else class="activity-list">
        <li
          v-for="item in currentItems"
          :key="activeTab + '-' + item.cardId"
          class="activity-item"
        >
          <span class="activity-mark" aria-hidden="true">{{ repoInitial(item.title) }}</span>
          <div class="activity-main">
            <div class="activity-row">
              <a
                class="activity-repo"
                :href="item.title"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{{ repoName(item.title) }}</span>
                <AppIcon name="arrow-up-right" :size="13" />
              </a>
              <time class="activity-time" :datetime="item.createdAt">
                {{ getPastTimeString(item.createdAt) }}{{ activeTab === 'stars' ? ' 帮点' : ' Fork' }}
              </time>
            </div>
            <p class="activity-context">
              {{ String(item.context || '').trim() || '作者还没有补充推荐语。' }}
            </p>
            <div class="activity-meta">
              <span>来自 {{ item.owner?.name || '匿名作者' }}</span>
              <span>本站帮点 {{ Number(item.starCount) || 0 }} · Fork {{ Number(item.forkCount) || 0 }}</span>
            </div>
          </div>
        </li>
      </ul>
    </div>
  </el-dialog>
</template>

<script>
import { getMyActivity } from '@/api/api'
import { getUserType } from '@/api/login'
import { getPastTimeString } from '@/utils/time'

export default {
  name: 'ActivityDialog',
  emits: ['browse'],
  data() {
    return {
      visible: false,
      loading: false,
      error: '',
      activeTab: 'stars',
      stars: [],
      forks: [],
      requestSeq: 0,
    }
  },
  computed: {
    currentItems() {
      return this.activeTab === 'stars' ? this.stars : this.forks
    },
    emptyTitle() {
      return this.activeTab === 'stars'
        ? '还没有帮点过项目'
        : '还没有 Fork 过仓库'
    },
    emptyDesc() {
      return this.activeTab === 'stars'
        ? '去项目广场挑一个喜欢的仓库，点亮第一颗星，对方也会收到提醒。'
        : '在项目广场点「Fork 仓库」，把想跟进的开源项目复制到自己的账号下。'
    },
  },
  methods: {
    getPastTimeString,
    open() {
      this.visible = true
      this.activeTab = 'stars'
      this.load()
    },
    async load() {
      const seq = ++this.requestSeq
      this.loading = true
      this.error = ''
      const res = await getMyActivity(getUserType())
      if (seq !== this.requestSeq) return
      this.stars = res.stars || []
      this.forks = res.forks || []
      this.error = res.error || ''
      this.loading = false
    },
    repoName(title) {
      return String(title || '')
        .replace(/^https:\/\/github\.com\//, '')
        .replace(/^https:\/\/gitee\.com\//, '')
    },
    repoInitial(title) {
      const parts = this.repoName(title).split('/').filter(Boolean)
      const leaf = parts.pop() || '#'
      return leaf.charAt(0).toUpperCase()
    },
    goBrowse() {
      this.visible = false
      this.$emit('browse')
    },
  },
}
</script>

<style scoped>
.activity-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.activity-tabs {
  display: flex;
  gap: 6px;
  padding: 4px;
  border: 1px solid var(--sb-line);
  border-radius: 12px;
  background: var(--sb-surface-muted);
}

.activity-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
  height: 36px;
  padding: 0 10px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: var(--sb-muted);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.activity-tab.active {
  border-color: rgba(43, 85, 230, 0.16);
  background: var(--sb-surface);
  color: var(--sb-primary);
  box-shadow: 0 2px 8px rgba(11, 22, 52, 0.06);
}

.activity-count {
  display: inline-grid;
  place-items: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(43, 85, 230, 0.08);
  color: inherit;
  font-family: var(--sb-mono);
  font-size: 10.5px;
  font-weight: 700;
}

.activity-lead {
  margin: 0;
  color: var(--sb-muted);
  font-size: 12.5px;
  line-height: 1.65;
}

.activity-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  margin: 8px 0;
  padding: 26px 16px;
  border: 1px dashed var(--sb-line);
  border-radius: 16px;
  color: var(--sb-muted);
  font-size: 13px;
  text-align: center;
}

.activity-state p {
  margin: 0;
}

.activity-state.is-error {
  color: var(--sb-danger, #c0392b);
}

.activity-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 28px 18px 26px;
  border: 1px dashed var(--sb-line);
  border-radius: 16px;
  background: linear-gradient(180deg, #fbfcff 0%, #f7f9ff 100%);
  text-align: center;
}

.activity-empty-icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 15px;
  background: var(--sb-star-soft, #fff6e5);
  color: var(--sb-star, #b7791f);
}

.activity-empty h3 {
  margin: 4px 0 0;
  color: var(--sb-ink);
  font-size: 15px;
}

.activity-empty p {
  max-width: 320px;
  margin: 0 0 6px;
  color: var(--sb-muted);
  font-size: 12.5px;
  line-height: 1.65;
}

.activity-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
  max-height: min(50vh, 430px);
  margin: 0;
  padding: 0 4px 0 0;
  overflow-y: auto;
  list-style: none;
  overscroll-behavior: contain;
}

.activity-item {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 12px 13px;
  border: 1px solid var(--sb-line);
  border-radius: 14px;
  background: var(--sb-surface);
}

.activity-mark {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 11px;
  background: linear-gradient(155deg, #edf2ff 0%, #f8faff 100%);
  color: var(--sb-primary);
  font-family: var(--sb-mono);
  font-size: 14px;
  font-weight: 700;
}

.activity-main {
  flex: 1;
  min-width: 0;
}

.activity-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.activity-repo {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  color: var(--sb-ink);
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.4;
  text-decoration: none;
  word-break: break-word;
}

.activity-repo:hover {
  color: var(--sb-primary);
}

.activity-repo :deep(svg) {
  flex-shrink: 0;
}

.activity-time {
  flex-shrink: 0;
  padding-top: 2px;
  color: var(--sb-faint);
  font-size: 11px;
  white-space: nowrap;
}

.activity-context {
  display: -webkit-box;
  margin: 5px 0 0;
  overflow: hidden;
  color: var(--sb-muted);
  font-size: 12.5px;
  line-height: 1.55;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.activity-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-top: 7px;
  color: var(--sb-faint);
  font-size: 11px;
}

@media (max-width: 560px) {
  .activity-tab {
    gap: 4px;
    padding: 0 6px;
    font-size: 12px;
  }

  .activity-item {
    padding: 11px;
  }

  .activity-time {
    font-size: 10.5px;
  }

  .activity-row {
    flex-direction: column;
    gap: 4px;
  }
}
</style>
<template>
  <section
    v-if="logined && (loading || error || pending > 0 || unavailableCount > 0 || count > 0)"
    class="return-card"
    data-return-favorites
  >
    <header class="return-head">
      <div class="return-title">
        <span class="return-icon"><AppIcon name="star-filled" :size="14" /></span>
        <h3>回赞提醒</h3>
      </div>
      <span v-if="error" class="return-badge quiet">加载失败</span>
      <span v-else-if="pending > 0" class="return-badge">{{ pending }} 人待回 Star</span>
      <span v-else class="return-badge quiet">已回完</span>
    </header>

    <p v-if="loading" class="return-empty">正在看看谁点亮了你…</p>
    <p v-else-if="error" class="return-empty return-error">{{ error }}</p>
    <template v-else>
      <p v-if="pending === 0 && unavailableCount === 0" class="return-empty">{{ emptyText }}</p>

      <ul v-if="pendingItems.length" class="return-list">
        <li
          v-for="item in pendingItems"
          :key="item.claimer.id"
          class="return-item"
        >
          <img
            v-if="avatarUrl(item.claimer.avatar)"
            class="return-avatar"
            :src="avatarUrl(item.claimer.avatar)"
            alt=""
            referrerpolicy="no-referrer"
            @error="item.claimer.avatar = ''"
          />
          <span v-else class="return-avatar fallback">
            {{ initial(item.claimer.name) }}
          </span>
          <div class="return-body">
            <div class="return-line">
              <strong>{{ item.claimer.name }}</strong>
              <span class="return-time">
                {{ getPastTimeString(item.lastClaimedAt) }}
              </span>
            </div>
            <p class="return-repo">
              <a
                class="return-repo-name"
                :href="item.card.title"
                target="_blank"
                rel="noopener noreferrer"
                title="去仓库看看，顺手提个 PR"
              >{{ repoName(item.card.title) }}</a>
              <span class="return-reward">{{ claimLabel(item) }}</span>
            </p>
          </div>
          <button
            class="return-btn"
            type="button"
            :disabled="returningId === item.claimer.id"
            @click="returnStar(item)"
          >
            <span
              v-if="returningId === item.claimer.id"
              class="sb-spin"
            ></span>
            <AppIcon v-else name="star-filled" :size="12" />
            {{ returningId === item.claimer.id ? '…' : '回 Star' }}
          </button>
        </li>
      </ul>

      <p v-if="unavailableCount > 0" class="return-note">
        另有 {{ unavailableCount }} 位帮过你的人暂无可回 Star 的仓库，等他们发布新仓库后再回来看看。
      </p>

      <div class="return-foot">
        <p class="return-pr-tip">
          Star 是打个照面。去对方仓库读读 README、提个 issue 或修一处文档，一个小 PR 比数字走得更远。
        </p>
        <p v-if="quota.limit" class="return-quota">
          今日已帮点 <strong>{{ quota.used }}/{{ quota.limit }}</strong> · 慢一点，账号更安全
          <button type="button" class="return-policy-link" @click="openPolicy">
            使用边界
          </button>
        </p>
      </div>
    </template>
  </section>
</template>

<script>
import bus from '@/lib/bus.js'
import { getReturnFavorites, starCard } from '@/api/api'
import { getUserType, isLogin } from '@/api/login.js'
import { getPastTimeString } from '@/utils/time'
import { returnStarMessage, errorMessage } from '@/lib/msg'
import { avatarUrl } from '@/lib/avatar.js'

export default {
  data() {
    return {
      logined: isLogin(),
      type: getUserType(),
      loading: false,
      error: '',
      count: 0,
      pending: 0,
      quota: { limit: 15, used: 0, remaining: 15, resetAt: '' },
      items: [],
      returningId: null,
      pollTimer: null,
    }
  },
  computed: {
    pendingItems() {
      return this.items.filter((item) => !item.returned && item.card)
    },
    unavailableCount() {
      return this.items.filter((item) => !item.returned && !item.card).length
    },
    emptyText() {
      if (!this.count) {
        return '有人帮你点 Star 后，会出现在这里，点一下就能回 Star。'
      }
      return '你已经把帮过你的人回 Star 了。'
    },
  },
  mounted() {
    this.fetchData()
    bus.on('afterUpdated', this.handleAfterUpdated)
    document.addEventListener('visibilitychange', this.handleVisibilityChange)
    // 有人新帮点后，20 秒内更新提醒卡并触发提醒
    this.pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.fetchData({ silent: true })
      }
    }, 20000)
  },
  beforeUnmount() {
    bus.off('afterUpdated', this.handleAfterUpdated)
    document.removeEventListener('visibilitychange', this.handleVisibilityChange)
    if (this.pollTimer) window.clearInterval(this.pollTimer)
    this.pollTimer = null
  },
  methods: {
    getPastTimeString,
    avatarUrl,
    handleAfterUpdated() {
      this.fetchData({ silent: true })
    },
    handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        this.fetchData({ silent: true })
      }
    },
    openPolicy() {
      bus.emit('openPolicy')
    },
    initial(name) {
      return (name || 'S').trim().charAt(0).toUpperCase()
    },
    repoName(title) {
      const text = String(title || '')
      return text.replace('https://github.com/', '').replace('https://gitee.com/', '')
    },
    claimLabel(item) {
      const claim = Number(item.claimCount) || 0
      const back = Number(item.returnedCount) || 0
      if (claim > 1 && back > 0) return `已回 ${back}/${claim}`
      if (claim > 1) return `帮过你 ${claim} 次`
      return '帮过你'
    },
    async fetchData(options = {}) {
      const silent = options && options.silent === true
      this.logined = isLogin()
      this.type = getUserType()
      if (!this.logined) {
        this.items = []
        this.count = 0
        this.pending = 0
        this.quota = { limit: 15, used: 0, remaining: 15, resetAt: '' }
        this.error = ''
        this.loading = false
        bus.emit('returnFavoritesLoaded', {
          loggedIn: false,
          pending: 0,
          count: 0,
          unseen: 0,
          unseenData: [],
        })
        return
      }
      if (!silent) {
        this.loading = true
        this.error = ''
      }
      const res = await getReturnFavorites(this.type)
      this.loading = false
      if (res.error) {
        this.error = res.error
        if (!silent) {
          this.items = []
          this.count = 0
          this.pending = 0
        }
        return
      }
      this.error = ''
      this.count = Number(res.count) || 0
      this.pending = Number(res.pending) || 0
      this.quota = res.quota && Number(res.quota.limit)
        ? res.quota
        : { limit: 15, used: 0, remaining: 15, resetAt: '' }
      this.items = Array.isArray(res.data) ? res.data : []
      bus.emit('returnFavoritesLoaded', {
        loggedIn: true,
        pending: this.pending,
        count: this.count,
        unseen: Number(res.unseen) || 0,
        unseenData: Array.isArray(res.unseenData) ? res.unseenData : [],
      })
    },
    async returnStar(item) {
      if (this.returningId || !item.card) return
      this.returningId = item.claimer.id
      const res = await starCard(this.type, item.card.id)
      this.returningId = null
      if (res.ok) {
        returnStarMessage()
        bus.emit('cardStarChanged', {
          cardId: item.card.id,
          starCount: res.card?.starCount,
          starred: true,
        })
        bus.emit('afterUpdated')
      } else {
        errorMessage(res.message)
        this.fetchData()
      }
    },
  },
}
</script>

<style scoped>
.return-card {
  margin-bottom: 14px;
  padding: 16px;
  border: 1px solid var(--sb-line);
  border-radius: 20px;
  background: var(--sb-surface);
  box-shadow: 0 1px 2px rgba(20, 33, 58, 0.04),
    0 10px 26px -14px rgba(20, 33, 58, 0.14);
}

.return-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.return-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.return-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: 10px;
  background: var(--sb-star-soft);
  color: var(--sb-star);
}

.return-title h3 {
  margin: 0;
  color: var(--sb-ink);
  font-size: 15px;
  font-weight: 700;
}

.return-badge {
  flex-shrink: 0;
  padding: 4px 9px;
  border: 1px solid #ecd6af;
  border-radius: 999px;
  background: var(--sb-star-soft);
  color: var(--sb-star-ink);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
}

.return-badge.quiet {
  border-color: var(--sb-line);
  background: var(--sb-surface-muted);
  color: var(--sb-faint);
  font-weight: 600;
}

.return-empty {
  margin: 0;
  color: var(--sb-muted);
  font-size: 13px;
  line-height: 1.62;
}

.return-error {
  color: #b4543a;
}

.return-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 320px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  scrollbar-width: thin;
}

.return-item {
  display: flex;
  align-items: center;
  gap: 9px;
  padding-top: 12px;
  border-top: 1px solid var(--sb-line);
}

.return-item:first-child {
  padding-top: 0;
  border-top: 0;
}

.return-avatar {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 50%;
  object-fit: cover;
  background: var(--sb-primary-soft);
}

.return-avatar.fallback {
  display: grid;
  place-items: center;
  color: var(--sb-primary-ink);
  font-size: 13px;
  font-weight: 700;
}

.return-body {
  min-width: 0;
  flex: 1;
}

.return-line {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
}

.return-line strong {
  overflow: hidden;
  color: var(--sb-ink);
  font-size: 13.5px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.return-time {
  flex-shrink: 0;
  color: var(--sb-faint);
  font-size: 12px;
}

.return-repo {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 4px 0 0;
  min-width: 0;
  color: var(--sb-muted);
  font-size: 12.5px;
  line-height: 1.45;
}

.return-repo-name {
  overflow: hidden;
  color: inherit;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.return-repo-name:hover {
  color: var(--sb-star-ink);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.return-reward {
  flex-shrink: 0;
  color: var(--sb-star-ink);
  font-size: 12px;
  font-weight: 700;
}

.return-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 80px;
  height: 38px;
  flex-shrink: 0;
  padding: 0 8px;
  border: 1px solid rgba(185, 121, 30, 0.36);
  border-radius: 11px;
  background: linear-gradient(180deg, #fcf5e8 0%, #f4e7d0 100%);
  color: var(--sb-star-ink);
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1;
  box-shadow: 0 1px 2px rgba(122, 79, 20, 0.06);
}

.return-btn:active:not(:disabled) {
  border-color: rgba(185, 121, 30, 0.55);
  background: linear-gradient(180deg, #f8eedb 0%, #eedcbd 100%);
}

.return-btn:disabled {
  opacity: 0.7;
}

.return-note {
  margin: 12px 0 0;
  padding-top: 10px;
  border-top: 1px solid var(--sb-line);
  color: var(--sb-muted);
  font-size: 12px;
  line-height: 1.55;
}

.return-foot {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--sb-line);
}

.return-pr-tip {
  margin: 0;
  color: var(--sb-muted);
  font-size: 12px;
  line-height: 1.6;
}

.return-quota {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px 6px;
  margin: 7px 0 0;
  color: var(--sb-faint);
  font-size: 11.5px;
  line-height: 1.5;
}

.return-quota strong {
  color: var(--sb-star-ink);
  font-weight: 700;
}

.return-policy-link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--sb-primary);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.5;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}
</style>
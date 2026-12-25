<template>
  <Transition name="return-toast">
    <aside
      v-if="toast"
      class="return-toast"
      role="status"
      aria-live="polite"
    >
      <div class="return-toast-avatar" aria-hidden="true">
        <img
          v-if="firstAvatar && !avatarFailed"
          :src="firstAvatar"
          alt=""
          referrerpolicy="no-referrer"
          @error="avatarFailed = true"
        />
        <AppIcon v-else name="star-filled" :size="17" />
      </div>

      <div class="return-toast-copy">
        <span class="return-toast-kicker">回赞提醒</span>
        <strong v-if="toast.first && toast.count === 1">
          {{ toast.first.claimer.name }} 帮你的「{{ firstRepo }}」点了 Star
        </strong>
        <strong v-else-if="toast.first">
          {{ toast.first.claimer.name }} 等 {{ toast.count }} 位朋友帮了你
        </strong>
        <strong v-else>
          有 {{ toast.count }} 位朋友帮了你的项目点 Star
        </strong>
        <p v-if="toast.pending > toast.count">
          还有 {{ toast.pending - toast.count }} 人待回 Star，回一颗星，也是一次照面。
        </p>
        <p v-else>回 TA 一颗 Star，也是一次照面。</p>
      </div>

      <div class="return-toast-actions">
        <button class="return-toast-go" type="button" @click="goReturn">
          去回 Star
        </button>
        <button
          class="return-toast-close"
          type="button"
          aria-label="关闭回赞提醒"
          @click="dismiss"
        >
          <AppIcon name="x" :size="13" />
        </button>
      </div>
    </aside>
  </Transition>
</template>

<script>
import bus from '@/lib/bus.js'
import { markReturnFavoritesSeen } from '@/api/api'
import { getUserType } from '@/api/login.js'
import { avatarUrl } from '@/lib/avatar.js'

export default {
  name: 'ReturnNotifier',
  data() {
    return {
      toast: null,
      lastKey: '',
      markedKey: '',
      hideTimer: null,
      marking: false,
      avatarFailed: false,
    }
  },
  computed: {
    firstAvatar() {
      const raw = this.toast?.first?.claimer?.avatar || ''
      return avatarUrl(raw)
    },
    firstRepo() {
      const text = String(this.toast?.first?.card?.title || '')
        .replace('https://github.com/', '')
        .replace('https://gitee.com/', '')
      return text.length > 24 ? `${text.slice(0, 23)}…` : text
    },
  },
  mounted() {
    bus.on('returnFavoritesLoaded', this.handleLoaded)
  },
  beforeUnmount() {
    bus.off('returnFavoritesLoaded', this.handleLoaded)
    this.clearTimer()
  },
  methods: {
    handleLoaded(payload) {
      if (!payload || !payload.loggedIn) {
        this.reset()
        return
      }
      const unseen = Number(payload.unseen) || 0
      if (unseen <= 0) {
        this.markedKey = ''
        return
      }
      const list = Array.isArray(payload.unseenData) ? payload.unseenData : []
      const first = list[0] || null
      const key = list.length
        ? list
            .map((item) => `${item.claimer?.id}-${item.lastClaimedAt}`)
            .join('|')
        : `count-${unseen}`
      if (key !== this.lastKey) {
        this.lastKey = key
        this.avatarFailed = false
        this.toast = {
          count: unseen,
          pending: Number(payload.pending) || 0,
          first,
        }
        this.autoHide()
      }
      if (key !== this.markedKey) {
        this.markedKey = key
        this.markSeen(key)
      }
    },
    async markSeen(key) {
      if (this.marking) return
      this.marking = true
      const res = await markReturnFavoritesSeen(getUserType())
      this.marking = false
      if (!res.ok && this.markedKey === key) this.markedKey = ''
    },
    goReturn() {
      const el = document.querySelector('[data-return-favorites]')
      this.dismiss()
      if (!el) return
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      try {
        el.animate(
          [
            { boxShadow: '0 0 0 0 rgba(185, 121, 30, 0.56)' },
            { boxShadow: '0 0 0 12px rgba(185, 121, 30, 0)' },
          ],
          { duration: 900, iterations: 2 },
        )
      } catch {
        // 老浏览器不支持 Web Animations 时，滚动定位仍然生效
      }
    },
    autoHide() {
      this.clearTimer()
      this.hideTimer = window.setTimeout(() => {
        this.toast = null
        this.hideTimer = null
      }, 14000)
    },
    dismiss() {
      this.clearTimer()
      this.toast = null
    },
    clearTimer() {
      if (this.hideTimer) window.clearTimeout(this.hideTimer)
      this.hideTimer = null
    },
    reset() {
      this.dismiss()
      this.lastKey = ''
      this.markedKey = ''
      this.marking = false
    },
  },
}
</script>

<style scoped>
.return-toast {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 70;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  width: min(430px, calc(100vw - 32px));
  padding: 14px 14px 14px 15px;
  border: 1px solid rgba(185, 121, 30, 0.34);
  border-radius: 18px;
  background:
    linear-gradient(135deg, rgba(255, 253, 247, 0.98), rgba(249, 243, 231, 0.98));
  color: var(--sb-ink);
  box-shadow:
    0 18px 42px -18px rgba(20, 33, 58, 0.42),
    0 2px 0 rgba(255, 255, 255, 0.7) inset;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.return-toast-avatar {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  overflow: hidden;
  border: 1px solid rgba(185, 121, 30, 0.3);
  border-radius: 50%;
  background: var(--sb-star-soft);
  color: var(--sb-star);
}

.return-toast-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.return-toast-copy {
  min-width: 0;
}

.return-toast-kicker {
  display: block;
  margin-bottom: 3px;
  color: var(--sb-star-ink);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.return-toast-copy strong {
  display: -webkit-box;
  overflow: hidden;
  color: var(--sb-ink);
  font-family: var(--sb-font-serif-cn);
  font-size: 14.5px;
  font-weight: 700;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.return-toast-copy p {
  margin: 3px 0 0;
  color: var(--sb-muted);
  font-size: 12.5px;
  line-height: 1.5;
}

.return-toast-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  align-self: stretch;
  justify-content: center;
}

.return-toast-go {
  flex-shrink: 0;
  height: 34px;
  padding: 0 13px;
  border: 1px solid rgba(185, 121, 30, 0.38);
  border-radius: 999px;
  background: linear-gradient(180deg, #fff6e4 0%, #f4e3c2 100%);
  color: var(--sb-star-ink);
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease;
}

.return-toast-go:hover {
  border-color: rgba(185, 121, 30, 0.62);
  background: linear-gradient(180deg, #fff2d9 0%, #efd6a9 100%);
  transform: translateY(-1px);
}

.return-toast-close {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--sb-faint);
  cursor: pointer;
}

.return-toast-close:hover {
  background: rgba(20, 33, 58, 0.06);
  color: var(--sb-ink);
}

.return-toast-enter-active,
.return-toast-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.return-toast-enter-from,
.return-toast-leave-to {
  opacity: 0;
  transform: translateY(12px) scale(0.98);
}

@media (max-width: 720px) {
  .return-toast {
    right: 12px;
    bottom: calc(14px + env(safe-area-inset-bottom, 0px));
    left: 12px;
    width: auto;
    gap: 10px;
    padding: 13px 12px 13px 13px;
    border-radius: 16px;
  }

  .return-toast-avatar {
    width: 36px;
    height: 36px;
  }

  .return-toast-copy strong {
    font-size: 13.5px;
  }

  .return-toast-copy p {
    font-size: 12px;
  }

  .return-toast-go {
    height: 34px;
    padding: 0 11px;
    font-size: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .return-toast-enter-active,
  .return-toast-leave-active {
    transition: none;
  }
}
</style>
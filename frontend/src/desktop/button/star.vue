<template>
  <button v-if="card.starred" class="sb-btn sb-btn-soft sb-btn-sm star-btn" type="button" disabled>
    <AppIcon name="check" :size="16" />
    {{ starredButton }}
  </button>
  <button v-else-if="starring" class="sb-btn sb-btn-primary sb-btn-sm star-btn" type="button" disabled>
    <span class="sb-spin"></span>
    {{ starringButton }}
  </button>
  <button v-else-if="cooldown" class="sb-btn sb-btn-primary sb-btn-sm star-btn" type="button" disabled>
    <span class="sb-spin"></span>
    {{ starCooldownButton }}
  </button>
  <button v-else class="sb-btn sb-btn-primary sb-btn-sm star-btn" type="button" @click="star">
    <AppIcon name="star-filled" :size="15" />
    {{ starButton }}
  </button>
</template>

<script>
import bus from '@/lib/bus.js'
import {
  starButton,
  starredButton,
  starringButton,
  starCooldownButton,
} from '@/assets/text.js'
import { starCard, getSharedCard } from '@/api/api'
import {
  starMessage,
  alreadyStarredMessage,
  errorMessage,
  nologinMessage,
} from '@/lib/msg'
import { isLogin, getUserType } from '@/api/login.js'

export default {
  props: {
    card: {
      type: Object,
      required: true,
    },
    cooldown: {
      type: Boolean,
      required: true,
    },
  },
  data() {
    return {
      starButton,
      starredButton,
      starCooldownButton,
      starringButton,
      starring: false,
    }
  },
  methods: {
    async refreshCardState(type) {
      try {
        const res = await getSharedCard(type, this.card.id)
        if (!res.card) return
        if (res.card.starCount !== undefined) this.card.starCount = res.card.starCount
        if (res.card.starred !== undefined) this.card.starred = res.card.starred
        if (res.card.forkCount !== undefined) this.card.forkCount = res.card.forkCount
        if (res.card.forked !== undefined) this.card.forked = res.card.forked
      } catch (err) {
        // 详情补拉失败时保留本地已帮点标记，不影响主流程
      }
    },
    emitStarChanged() {
      bus.emit('cardStarChanged', {
        cardId: this.card.id,
        starCount: this.card.starCount,
        starred: true,
      })
    },
    async star() {
      const type = this.card.type || getUserType()
      if (!isLogin(type)) {
        nologinMessage()
        return
      }
      this.$emit('star')
      this.starring = true
      const res = await starCard(type, this.card.id)
      this.starring = false
      if (res.ok) {
        this.card.starred = true
        this.card.starCount =
          res.card?.starCount ?? (Number(this.card.starCount) || 0) + 1
        starMessage()
        this.emitStarChanged()
        bus.emit('afterUpdated')
        return
      }
      if (
        res.code === 'ALREADY_STARRED' ||
        (res.message && res.message.includes('已经帮'))
      ) {
        this.card.starred = true
        if (!Number(this.card.starCount)) this.card.starCount = 1
        alreadyStarredMessage()
        await this.refreshCardState(type)
        this.emitStarChanged()
        bus.emit('afterUpdated')
        return
      }
      errorMessage(res.message)
    },
  },
}
</script>

<style scoped>
.star-btn {
  min-width: 118px;
  height: 38px;
}

.star-btn.sb-btn-primary .app-icon {
  color: #3c2908;
  filter: drop-shadow(0 1px 0 rgba(255, 247, 220, 0.45));
}
</style>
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
import { starCard } from '@/api/api'
import { starMessage, errorMessage, nologinMessage } from '@/lib/msg'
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
    async star() {
      const type = this.card.type || getUserType()
      if (!isLogin(type)) {
        nologinMessage()
      } else {
        this.$emit('star')
        this.starring = true
        const res = await starCard(type, this.card.id)
        this.starring = false
        if (res.ok) {
          this.card.starred = true
          this.card.starCount =
            res.card?.starCount ?? (Number(this.card.starCount) || 0) + 1
          starMessage()
          bus.emit('afterUpdated')
        } else {
          if (res.message && res.message.includes('已经帮')) {
            this.card.starred = true
          }
          errorMessage(res.message)
        }
      }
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
  color: var(--sb-gold-soft);
}
</style>
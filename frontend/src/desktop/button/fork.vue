<template>
  <button v-if="card.forked" class="sb-btn sb-btn-soft sb-btn-sm fork-btn" type="button" disabled>
    <AppIcon name="check" :size="16" />
    {{ forkedButton }}
  </button>
  <button v-else-if="forking" class="sb-btn sb-btn-ghost sb-btn-sm fork-btn" type="button" disabled>
    <span class="sb-spin"></span>
    {{ forkingButton }}
  </button>
  <button v-else-if="cooldown" class="sb-btn sb-btn-ghost sb-btn-sm fork-btn" type="button" disabled>
    <span class="sb-spin"></span>
    请稍候...
  </button>
  <button v-else class="sb-btn sb-btn-ghost sb-btn-sm fork-btn" type="button" @click="fork">
    <AppIcon name="fork" :size="15" />
    {{ forkButton }}
  </button>
</template>

<script>
import bus from '@/lib/bus.js'
import { forkButton, forkingButton, forkedButton } from '@/assets/text.js'
import { forkCard } from '@/api/api'
import { forkMessage, errorMessage, nologinMessage } from '@/lib/msg'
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
      forkButton,
      forkingButton,
      forkedButton,
      forking: false,
    }
  },
  methods: {
    async fork() {
      const type = this.card.type || getUserType()
      if (!isLogin(type)) {
        nologinMessage()
        return
      }
      this.$emit('fork')
      this.forking = true
      const res = await forkCard(type, this.card.id)
      this.forking = false
      if (res.ok) {
        this.card.forked = true
        this.card.forkCount =
          res.card?.forkCount ?? (Number(this.card.forkCount) || 0) + 1
        if (res.card?.repo) this.card.repo = res.card.repo
        if (res.card?.starred !== undefined) this.card.starred = res.card.starred
        if (res.card?.starCount !== undefined) this.card.starCount = res.card.starCount
        forkMessage()
        bus.emit('afterUpdated')
      } else {
        if (res.message && res.message.includes('已经 Fork')) {
          this.card.forked = true
        }
        errorMessage(res.message)
      }
    },
  },
}
</script>

<style scoped>
.fork-btn {
  min-width: 112px;
  height: 38px;
}
</style>
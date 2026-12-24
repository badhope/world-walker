<template>
  <div v-if="isLogin" class="fab-wrap">
    <button class="fab" type="button" @click="handleClick">
      <AppIcon name="plus" :size="19" />
      <span>发布仓库</span>
    </button>
    <PublicDialog ref="PublicDialog" />
  </div>
</template>

<script>
import bus from '@/lib/bus.js'
import PublicDialog from '@/mobile/dialog/public_dialog.vue'
import { nologinMessage } from '@/lib/msg.js'
import { isLogin } from '@/api/login.js'

export default {
  data() {
    return {
      isLogin: isLogin(),
    }
  },
  mounted() {
    bus.on('afterUpdated', this.fetchData)
  },
  beforeUnmount() {
    bus.off('afterUpdated', this.fetchData)
  },
  methods: {
    fetchData() {
      this.isLogin = isLogin()
    },
    handleClick() {
      if (isLogin()) {
        this.$refs.PublicDialog.openPage()
      } else {
        nologinMessage()
      }
    },
  },
  components: { PublicDialog },
}
</script>

<style scoped>
.fab-wrap {
  position: fixed;
  right: 16px;
  bottom: calc(18px + env(safe-area-inset-bottom, 0px));
  z-index: 30;
}

.fab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 50px;
  padding: 0 18px;
  border: 0;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffd47d 0%, #f2b84b 100%);
  color: #1a223b;
  font-size: 14.5px;
  font-weight: 700;
  letter-spacing: 0.01em;
  box-shadow: 0 12px 26px -8px rgba(242, 184, 75, 0.7),
    0 3px 8px rgba(11, 22, 52, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.42);
  transition: transform 0.16s ease, filter 0.18s ease;
}

.fab:active {
  filter: brightness(0.96);
  transform: scale(0.97);
}
</style>
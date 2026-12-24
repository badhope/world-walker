<template>
  <div class="public-wrap">
    <PublicDialog ref="PublicDialog" />
    <button class="sb-btn sb-btn-primary sb-btn-lg sb-btn-block public-button" type="button" @click="handleClick">
      <AppIcon name="plus" :size="18" />
      发布仓库
    </button>
  </div>
</template>

<script>
import PublicDialog from '@/desktop/dialog/public_dialog.vue'
import { nologinMessage } from '@/lib/msg.js'
import { isLogin } from '@/api/login.js'

export default {
  methods: {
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
.public-wrap {
  width: 100%;
}
</style>
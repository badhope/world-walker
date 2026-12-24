<template>
  <button
    class="sb-btn sb-btn-ghost sb-btn-sm share-trigger"
    :class="{ 'share-trigger-icon': iconOnly }"
    type="button"
    :title="title"
    :aria-label="title"
    @click="openShare"
  >
    <AppIcon name="share" :size="15" />
    <span v-if="!iconOnly">{{ label }}</span>
  </button>

  <ShareDialog ref="dialog" />
</template>

<script>
import ShareDialog from '@/components/ShareDialog.vue'
import { getCardShareMeta, getRepoFullName, getSiteShareMeta } from '@/lib/share.js'

export default {
  name: 'ShareButton',
  components: { ShareDialog },
  props: {
    card: {
      type: Object,
      default: null,
    },
    label: {
      type: String,
      default: '分享',
    },
    iconOnly: {
      type: Boolean,
      default: false,
    },
  },
  computed: {
    title() {
      if (this.card) {
        return '分享 ' + getRepoFullName(this.card.title)
      }
      return '分享 StarBridge 星桥'
    },
  },
  methods: {
    openShare() {
      const meta = this.card ? getCardShareMeta(this.card) : getSiteShareMeta()
      this.$refs.dialog.open(meta)
    },
  },
}
</script>

<style scoped>
.share-trigger {
  white-space: nowrap;
}

.share-trigger-icon {
  width: 38px;
  padding: 0;
}
</style>
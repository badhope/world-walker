<template>
  <button class="sb-btn sb-btn-ghost sb-btn-sm" type="button" @click="edit">
    <AppIcon name="edit" :size="15" />
    {{ editButton }}
  </button>

  <EditDialog ref="editDialog" />
</template>

<script>
import { editButton } from '@/assets/text.js'
import EditDialog from '../dialog/edit_dialog.vue'

export default {
  components: { EditDialog },
  props: {
    card: {
      type: Object,
      required: true,
    },
  },
  data() {
    return {
      editButton,
    }
  },
  methods: {
    edit() {
      this.$refs.editDialog.openPage(this.card)
    },
  },
}
</script>
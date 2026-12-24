<template>
  <button class="sb-btn sb-btn-danger-ghost sb-btn-sm" type="button" @click="remove">
    <AppIcon name="trash" :size="15" />
    {{ deleteButton }}
  </button>
</template>

<script>
import bus from '@/lib/bus.js'
import { deleteConfirm } from '@/lib/confirm.js'
import { deleteMessage, nologinMessage, errorMessage } from '@/lib/msg'
import { deleteButton } from '@/assets/text.js'
import { deleteCard } from '@/api/api'
import { getUserType, isLogin } from '@/api/login'

export default {
  props: {
    card: {
      type: Object,
      required: true,
    },
  },
  data() {
    return {
      deleteButton,
    }
  },
  methods: {
    async remove() {
      if (!isLogin()) {
        nologinMessage()
        return
      }
      if (await deleteConfirm()) {
        var res = await deleteCard(getUserType(), this.card.id)
        if (res.ok) {
          deleteMessage()
          bus.emit('updateCard', {})
          bus.emit('cardDeleted', {
            cardId: this.card.id,
            type: getUserType(),
          })
        } else {
          errorMessage(res.message)
        }
      }
    },
  },
}
</script>
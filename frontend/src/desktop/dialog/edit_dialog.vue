<template>
  <el-dialog
    v-model="dialogVisible"
    class="sb-dialog form-dialog"
    width="520px"
    align-center
    append-to-body
    :show-close="false"
  >
    <template #header>
      <div class="dialog-head">
        <div>
          <span class="dialog-kicker">{{ type }} 频道</span>
          <h2 class="dialog-title">{{ editDialogTitle }}</h2>
        </div>
        <button
          class="dialog-close"
          type="button"
          aria-label="关闭修改弹窗"
          @click="dialogVisible = false"
        >
          <AppIcon name="x" :size="17" />
        </button>
      </div>
    </template>

    <div class="form-shell">
      <div class="form-body">
        <label class="form-field">
          <span class="field-label">仓库地址</span>
          <el-input v-model="title" disabled />
          <span class="field-hint">仓库地址发布后不可修改，如需更换请删除后重新发布。</span>
        </label>

        <label class="form-field">
          <span class="field-label">项目简介 <em>选填</em></span>
          <el-input
            v-model="context"
            placeholder="用一两句话告诉大家，这个项目解决什么问题？"
            maxlength="150"
            show-word-limit
            :autosize="{ minRows: 3, maxRows: 6 }"
            type="textarea"
          />
          <span class="field-hint">
            这里写你的推荐语，展示在卡片最前面；仓库官网简介会自动刷新。
          </span>
        </label>

        <div class="mutual-note">
          <span class="mutual-note-icon">
            <AppIcon name="star-filled" :size="16" />
          </span>
          <div>
            <h3>修改后立即生效</h3>
            <p>更新推荐语并自动刷新仓库官网简介；已有的帮点记录和回赞提醒都会保留。</p>
          </div>
        </div>

        <p v-if="saveError" class="form-error" role="alert">{{ saveError }}</p>
      </div>

      <div class="dialog-actions">
        <button class="sb-btn sb-btn-ghost" type="button" @click="dialogVisible = false">
          取消
        </button>
        <button
          class="sb-btn sb-btn-primary"
          type="button"
          :disabled="saving"
          @click="handleEditButton"
        >
          {{ saving ? '正在保存…' : '保存修改' }}
        </button>
      </div>
    </div>
  </el-dialog>
</template>

<script>
import bus from '@/lib/bus.js'
import { editDialogTitle } from '@/assets/text.js'
import { getUserType } from '@/api/login.js'
import { editCard } from '@/api/api'
import { editMessage, errorMessage } from '@/lib/msg.js'

export default {
  props: {
    card: {
      type: Object,
      required: true,
    },
  },
  data() {
    return {
      editDialogTitle,
      dialogVisible: false,
      type: getUserType(),
      cardId: undefined,
      title: '',
      context: '',
      saving: false,
      saveError: '',
    }
  },
  methods: {
    openPage(data) {
      this.type = getUserType()
      this.title = data.title
      this.context = data.context
      this.cardId = data.id
      this.saveError = ''
      this.dialogVisible = true
    },
    async handleEditButton() {
      if (this.saving) return
      this.saving = true
      this.saveError = ''
      const res = await editCard(
        this.type,
        this.cardId,
        this.title,
        this.context || ''
      )
      this.saving = false
      if (res.ok) {
        editMessage()
        this.dialogVisible = false
        bus.emit('updateCard', {
          type: getUserType(),
          page: 1,
        })
        bus.emit('cardUpdated', {
          cardId: this.cardId,
          type: getUserType(),
        })
      } else {
        this.saveError = res.message
        errorMessage(res.message)
      }
    },
  },
}
</script>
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
          <h2 class="dialog-title">{{ publicDialogTitle }}</h2>
        </div>
        <button
          class="dialog-close"
          type="button"
          aria-label="关闭发布弹窗"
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
          <el-input
            v-model="title"
            :placeholder="handleTitle()"
            clearable
            size="large"
          />
          <span class="field-hint">
            请填写公开仓库链接，例如 https://{{ type.toLowerCase() }}.com/owner/repo
          </span>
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
            不填也可以，平台会自动读取仓库官网简介；这里写你的推荐语，展示在卡片最前面。
          </span>
        </label>

        <div class="mutual-note">
          <span class="mutual-note-icon">
            <AppIcon name="star-filled" :size="16" />
          </span>
          <div>
            <h3>你帮我点，我也帮你点</h3>
            <p>
              发布完全免费。别人帮你的仓库点亮 Star 后，会出现在回赞提醒里；你帮别人点过，对方也会收到提醒。
            </p>
          </div>
        </div>

        <ul class="mutual-steps" aria-label="互助流程">
          <li><span>01</span>发布公开仓库</li>
          <li><span>02</span>帮别人点亮 Star</li>
          <li><span>03</span>收到提醒，一键回 Star</li>
        </ul>

        <p v-if="submitError" class="form-error" role="alert">{{ submitError }}</p>
      </div>

      <div class="dialog-actions">
        <button class="sb-btn sb-btn-ghost" type="button" @click="dialogVisible = false">
          取消
        </button>
        <button
          class="sb-btn sb-btn-primary"
          type="button"
          :disabled="publishing"
          @click="handlePublicButton"
        >
          {{ publishing ? '正在发布…' : '发布仓库' }}
        </button>
      </div>
    </div>
  </el-dialog>
</template>

<script>
import bus from '@/lib/bus.js'
import { publicDialogTitle } from '@/assets/text.js'
import { getUserType } from '@/api/login.js'
import { publicCard } from '@/api/api'
import { publicMessage, urlErrorMessage, errorMessage } from '@/lib/msg.js'
import { validateUrl } from '@/utils/validate.js'
import { publicConfirm } from '@/lib/confirm.js'

export default {
  data() {
    return {
      publicDialogTitle,
      dialogVisible: false,
      type: getUserType(),
      title: '',
      context: '',
      publishing: false,
      submitError: '',
    }
  },
  mounted() {
    bus.on('afterUpdated', this.fetchData)
  },
  beforeUnmount() {
    bus.off('afterUpdated', this.fetchData)
  },
  methods: {
    openPage() {
      this.type = getUserType()
      this.submitError = ''
      this.dialogVisible = true
    },
    fetchData() {
      this.type = getUserType()
    },
    async handlePublicButton() {
      if (this.publishing) return
      if (!validateUrl(this.title || '', this.type)) {
        urlErrorMessage()
        return
      }
      if (await publicConfirm(this.type)) {
        this.publishing = true
        this.submitError = ''
        const res = await publicCard(this.type, this.title, this.context || '')
        this.publishing = false
        if (res.ok) {
          publicMessage()
          this.dialogVisible = false
          bus.emit('updateCard', {
            type: getUserType(),
            page: 1,
          })
          this.title = ''
          this.context = ''
        } else {
          this.submitError = res.message
          errorMessage(res.message)
        }
      }
    },
    handleTitle() {
      return 'https://' + this.type.toLowerCase() + '.com/owner/repo'
    },
  },
}
</script>
<template>
  <el-dialog
    v-model="dialogVisible"
    class="sb-dialog share-dialog"
    width="440px"
    align-center
    append-to-body
    :show-close="false"
    :title="meta.title"
  >
    <template #header>
      <div class="dialog-head">
        <div>
          <span class="dialog-kicker">{{ meta.kicker }}</span>
          <h2 class="dialog-title">{{ meta.title }}</h2>
        </div>
        <button
          class="dialog-close"
          type="button"
          aria-label="关闭分享弹窗"
          @click="dialogVisible = false"
        >
          <AppIcon name="x" :size="17" />
        </button>
      </div>
    </template>

    <div class="share-body">
      <p class="share-lead">{{ meta.desc }}</p>

      <div class="share-preview">
        <div class="share-preview-mark" :class="{ 'is-site': meta.isSite }">
          <BrandMark v-if="meta.isSite" :size="44" />
          <AppIcon v-else name="repo" :size="22" />
        </div>
        <div class="share-preview-copy">
          <strong>{{ meta.name }}</strong>
          <span>{{ meta.sub }}</span>
        </div>
      </div>

      <label class="share-field">
        <span class="share-field-label">分享链接</span>
        <span class="share-link-row">
          <span class="share-link-text">{{ meta.url }}</span>
          <button class="share-copy-inline" type="button" @click="copy">
            {{ copied ? '已复制' : '复制' }}
          </button>
        </span>
      </label>

      <div v-if="meta.badgeMarkdown" class="share-field">
        <span class="share-field-label">
          README 徽章
          <small class="share-field-note">挂回仓库，读者点徽章就能来星桥</small>
        </span>
        <span class="share-badge-preview">
          <img
            v-if="!badgeBroken"
            :src="meta.badgeUrl"
            :alt="`${meta.name} 的 StarBridge 星桥徽章`"
            width="236"
            height="32"
            loading="lazy"
            @error="badgeBroken = true"
          />
          <span v-else class="share-badge-fallback">StarBridge 星桥 · 本站帮点</span>
        </span>
        <span class="share-link-row share-badge-code">
          <span class="share-link-text">{{ meta.badgeMarkdown }}</span>
          <button class="share-copy-inline" type="button" @click="copyBadge">
            {{ badgeCopied ? '已复制' : '复制' }}
          </button>
        </span>
      </div>

      <div class="share-actions">
        <button
          v-if="canNativeShare"
          class="sb-btn sb-btn-primary sb-btn-lg sb-btn-block"
          type="button"
          @click="handleNativeShare"
        >
          <AppIcon name="share" :size="17" />
          调起系统分享
        </button>
        <button
          class="sb-btn sb-btn-lg sb-btn-block"
          :class="canNativeShare ? 'sb-btn-ghost' : 'sb-btn-primary'"
          type="button"
          @click="copy"
        >
          <AppIcon :name="copied ? 'check' : 'copy'" :size="17" />
          {{ copied ? '已复制，去粘贴给朋友' : '复制分享链接' }}
        </button>
      </div>

      <p class="share-tip">
        好友打开链接会先看到项目介绍，点进星桥登录 GitHub 就能帮点 Star。微信内若打不开登录页，用右上角「在浏览器打开」再试。
      </p>
    </div>
  </el-dialog>
</template>

<script>
import BrandMark from '@/components/BrandMark.vue'
import { errorMessage } from '@/lib/msg.js'
import {
  canUseNativeShare,
  copyToClipboard,
  getSiteShareMeta,
  nativeShare,
} from '@/lib/share.js'

export default {
  name: 'ShareDialog',
  components: { BrandMark },
  data() {
    return {
      dialogVisible: false,
      canNativeShare: false,
      copied: false,
      copyTimer: null,
      badgeCopied: false,
      badgeTimer: null,
      badgeBroken: false,
      meta: getSiteShareMeta(),
    }
  },
  beforeUnmount() {
    if (this.copyTimer) clearTimeout(this.copyTimer)
    if (this.badgeTimer) clearTimeout(this.badgeTimer)
  },
  methods: {
    open(meta) {
      this.meta = meta || getSiteShareMeta()
      this.copied = false
      this.badgeCopied = false
      this.badgeBroken = false
      this.canNativeShare = canUseNativeShare()
      this.dialogVisible = true
    },
    async copy() {
      const ok = await copyToClipboard(this.meta.url)
      if (!ok) {
        errorMessage('复制失败，请长按或选中链接手动复制。')
        return
      }
      this.copied = true
      if (this.copyTimer) clearTimeout(this.copyTimer)
      this.copyTimer = setTimeout(() => {
        this.copied = false
      }, 2400)
    },
    async copyBadge() {
      if (!this.meta.badgeMarkdown) return
      const ok = await copyToClipboard(this.meta.badgeMarkdown)
      if (!ok) {
        errorMessage('复制失败，请长按或选中 Markdown 手动复制。')
        return
      }
      this.badgeCopied = true
      if (this.badgeTimer) clearTimeout(this.badgeTimer)
      this.badgeTimer = setTimeout(() => {
        this.badgeCopied = false
      }, 2400)
    },
    async handleNativeShare() {
      const res = await nativeShare({
        title: 'StarBridge · 星桥',
        text: this.meta.shareText,
        url: this.meta.url,
      })
      if (res.ok || res.cancelled) return
      errorMessage(res.message || '系统分享不可用，已改为复制链接。')
      await this.copy()
    },
  },
}
</script>

<style>
.el-dialog.share-dialog {
  max-width: calc(100vw - 24px);
}

.share-dialog .share-body {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.share-dialog .share-lead {
  margin: 0;
  color: var(--sb-muted);
  font-size: 13.5px;
  line-height: 1.72;
}

.share-dialog .share-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 15px;
  border: 1px solid var(--sb-line);
  border-radius: 16px;
  background: radial-gradient(
      180px 100px at 94% 0%,
      rgba(201, 155, 78, 0.11),
      transparent 72%
    ),
    linear-gradient(180deg, #fcf8f0 0%, #f7f1e5 100%);
}

.share-dialog .share-preview-mark {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: 13px;
  background: linear-gradient(155deg, #1b2d4a 0%, var(--sb-navy) 100%);
  color: var(--sb-gold-soft);
  box-shadow: 0 8px 18px rgba(16, 27, 49, 0.18);
}

.share-dialog .share-preview-mark.is-site {
  background: transparent;
  box-shadow: none;
}

.share-dialog .share-preview-copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.share-dialog .share-preview-copy strong {
  overflow: hidden;
  color: var(--sb-ink);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.share-dialog .share-preview-copy span {
  display: -webkit-box;
  overflow: hidden;
  color: var(--sb-muted);
  font-size: 12.5px;
  line-height: 1.52;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.share-dialog .share-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.share-dialog .share-field-label {
  color: var(--sb-ink);
  font-size: 13px;
  font-weight: 650;
}

.share-dialog .share-link-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 5px 5px 12px;
  border: 1px solid var(--sb-line-strong);
  border-radius: 13px;
  background: var(--sb-surface);
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.share-dialog .share-link-row:focus-within {
  border-color: var(--sb-primary);
  box-shadow: 0 0 0 3px rgba(31, 63, 110, 0.13);
}

.share-dialog .share-link-text {
  min-width: 0;
  flex: 1;
  padding: 4px 0;
  color: var(--sb-ink);
  font-family: var(--sb-mono);
  font-size: 12.5px;
  line-height: 1.55;
  overflow-wrap: anywhere;
  user-select: all;
  -webkit-user-select: all;
}

.share-dialog .share-copy-inline {
  height: 36px;
  flex-shrink: 0;
  padding: 0 13px;
  border: 0;
  border-radius: 9px;
  background: var(--sb-primary-soft);
  color: var(--sb-primary-ink);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.18s ease;
}

.share-dialog .share-copy-inline:hover {
  background: #eadfcd;
}

.share-dialog .share-actions {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.share-dialog .share-actions .sb-btn {
  height: 46px;
  font-size: 14px;
}

.share-dialog .share-tip {
  display: flex;
  gap: 7px;
  margin: 0;
  padding: 11px 12px;
  border: 1px solid rgba(220, 196, 155, 0.5);
  border-radius: 11px;
  background: var(--sb-star-soft);
  color: var(--sb-star-ink);
  font-size: 12.5px;
  line-height: 1.65;
}

.share-dialog .share-tip::before {
  content: "";
  width: 6px;
  height: 6px;
  flex-shrink: 0;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--sb-gold);
}

.share-dialog .share-field-note {
  margin-left: 6px;
  color: var(--sb-muted);
  font-size: 11.5px;
  font-weight: 500;
}

.share-dialog .share-badge-preview {
  display: flex;
  align-items: center;
  min-height: 48px;
  padding: 8px 10px;
  border: 1px solid var(--sb-line);
  border-radius: 12px;
  background: var(--sb-bg);
}

.share-dialog .share-badge-preview img {
  display: block;
  width: 236px;
  max-width: 100%;
  height: auto;
}

.share-dialog .share-badge-fallback {
  color: var(--sb-star-ink);
  font-size: 12.5px;
}

.share-dialog .share-badge-code .share-link-text {
  display: -webkit-box;
  overflow: hidden;
  font-size: 11.5px;
  line-height: 1.55;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

@media (max-width: 640px) {
  .el-dialog.share-dialog {
    width: calc(100vw - 24px) !important;
    margin: auto;
    border-radius: 22px;
  }

  .share-dialog .el-dialog__header {
    padding: 19px 20px 0;
  }

  .share-dialog .el-dialog__body {
    max-height: calc(100vh - 132px);
    max-height: calc(100dvh - 132px);
    overflow-y: auto;
    padding: 14px 20px 20px;
  }

  .share-dialog .dialog-title {
    font-size: 20px;
  }

  .share-dialog .share-actions .sb-btn {
    height: 48px;
    font-size: 14.5px;
  }
}
</style>
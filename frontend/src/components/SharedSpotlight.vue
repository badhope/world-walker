<template>
  <section class="shared-spotlight" aria-live="polite">
    <svg class="shared-orbit" viewBox="0 0 420 180" fill="none" aria-hidden="true">
      <path
        d="M4 156C82 66 168 30 236 32c72 2 132 38 178 120"
        stroke="#c99b4e"
        stroke-opacity="0.32"
        stroke-width="1.2"
      />
      <path
        d="M58 154c48-50 102-74 158-76 58-2 108 20 148 68"
        stroke="#c99b4e"
        stroke-opacity="0.5"
        stroke-width="1.1"
        stroke-dasharray="1 7"
        stroke-linecap="round"
      />
      <circle cx="236" cy="42" r="2.6" fill="#ead2a4" />
      <circle cx="150" cy="72" r="1.8" fill="#d8c091" fill-opacity="0.75" />
      <circle cx="330" cy="70" r="1.8" fill="#d8c091" fill-opacity="0.6" />
      <circle cx="382" cy="116" r="1.6" fill="#c99b4e" fill-opacity="0.8" />
      <circle cx="88" cy="112" r="1.4" fill="#d8c091" fill-opacity="0.5" />
    </svg>

    <div v-if="loading" class="shared-loading">
      <span class="shared-eyebrow">有人把一个开源项目递给了你</span>
      <span class="shared-skeleton shared-skeleton-title"></span>
      <span class="shared-skeleton shared-skeleton-line"></span>
      <span class="shared-skeleton shared-skeleton-line is-short"></span>
    </div>

    <template v-else-if="error">
      <div class="shared-error-copy">
        <span class="shared-eyebrow"><span class="shared-eyebrow-dot"></span>分享链接</span>
        <h2 class="shared-error-title">这个项目暂时没能打开</h2>
        <p class="shared-error-desc">{{ error }}</p>
      </div>
      <button class="shared-dismiss is-solid" type="button" @click="$emit('dismiss')">
        看看其他仓库
      </button>
    </template>

    <template v-else-if="card">
      <div class="shared-main">
        <div class="shared-eyebrow">
          <span class="shared-eyebrow-dot"></span>
          有人把一个开源项目递给了你
        </div>
        <div class="shared-heading">
          <span class="shared-mark" aria-hidden="true">{{ initial }}</span>
          <div class="shared-heading-copy">
            <a
              class="shared-repo"
              :href="card.title"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ repoName }}
              <AppIcon name="arrow-up-right" :size="15" />
            </a>
            <div class="shared-meta">
              <span class="shared-type">
                <span class="shared-type-dot"></span>
                {{ card.type || 'GitHub' }}
              </span>
              <span v-if="card.repo?.language">{{ card.repo.language }}</span>
              <span v-if="card.repo">
                平台 <strong>{{ Number(card.repo.stars) || 0 }}</strong> Star ·
                <strong>{{ Number(card.repo.forks) || 0 }}</strong> Fork
              </span>
              <span>
                本站帮点 <strong>{{ Number(card.starCount) || 0 }}</strong> ·
                Fork <strong>{{ Number(card.forkCount) || 0 }}</strong>
              </span>
              <span v-if="card.starred" class="shared-state is-done">
                <AppIcon name="check" :size="12" />
                你已帮点
              </span>
            </div>
          </div>
        </div>
        <p class="shared-desc">{{ description }}</p>
        <p v-if="officialDescription" class="shared-official-desc">
          仓库简介：{{ officialDescription }}
        </p>
        <p class="shared-invite">
          {{
            isOwner
              ? '把链接发给朋友，他们打开并登录就能帮你点 Star 或 Fork。'
              : '点一下「帮点 Star」帮对方点亮项目，也可以「Fork 仓库」复制到自己账号；互相帮过的仓库，会出现在彼此的回赞提醒里。'
          }}
        </p>
      </div>

      <div class="shared-side">
        <div class="shared-actions">
          <slot name="actions" />
        </div>
        <button class="shared-dismiss" type="button" @click="$emit('dismiss')">
          先看看其他仓库
        </button>
      </div>
    </template>
  </section>
</template>

<script>
import { getRepoFullName } from '@/lib/share.js'

export default {
  name: 'SharedSpotlight',
  props: {
    card: {
      type: Object,
      default: null,
    },
    loading: {
      type: Boolean,
      default: false,
    },
    error: {
      type: String,
      default: '',
    },
    isOwner: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['dismiss'],
  computed: {
    repoName() {
      return this.card ? getRepoFullName(this.card.title) : ''
    },
    initial() {
      const name = this.repoName || 'S'
      const leaf = name.includes('/') ? name.split('/').pop() : name
      return leaf.slice(0, 1).toUpperCase()
    },
    description() {
      const context = String(this.card?.context || '').trim()
      const repoDesc = String(this.card?.repo?.description || '').trim()
      return (
        context ||
        repoDesc ||
        '作者还没有补充仓库简介，点开去 GitHub 看看吧。'
      )
    },
    officialDescription() {
      const context = String(this.card?.context || '').trim()
      const repoDesc = String(this.card?.repo?.description || '').trim()
      if (!context || !repoDesc) return ''
      const a = this.normalizeText(context)
      const b = this.normalizeText(repoDesc)
      if (!a || !b || a === b || a.includes(b) || b.includes(a)) return ''
      return repoDesc
    },
  },
  methods: {
    normalizeText(value) {
      return String(value || '')
        .toLowerCase()
        .replace(/[\s，。,.!?！？：:；;、"'“”‘’（）()\-—_]/g, '')
    },
  },
}
</script>

<style scoped>
.shared-spotlight {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 22px;
  padding: 22px 24px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 22px;
  background: radial-gradient(
      520px 220px at 88% -40%,
      rgba(201, 155, 78, 0.24),
      transparent 65%
    ),
    linear-gradient(135deg, #081a2d 0%, #0f2540 55%, #173254 100%);
  color: #ffffff;
  box-shadow: 0 24px 50px -24px rgba(2, 10, 20, 0.6);
}

.shared-orbit {
  position: absolute;
  top: -20px;
  right: 60px;
  width: 420px;
  pointer-events: none;
}

.shared-main {
  position: relative;
  z-index: 1;
  min-width: 0;
  flex: 1;
}

.shared-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--sb-gold-soft);
  font-family: var(--sb-mono);
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.shared-eyebrow-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--sb-gold);
  box-shadow: 0 0 0 4px rgba(201, 155, 78, 0.16);
}

.shared-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 11px;
}

.shared-mark {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.09);
  color: var(--sb-gold-soft);
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.shared-heading-copy {
  min-width: 0;
}

.shared-repo {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #ffffff;
  font-size: 21px;
  font-weight: 700;
  letter-spacing: -0.015em;
  line-height: 1.28;
  transition: color 0.18s ease;
}

.shared-repo:hover {
  color: var(--sb-gold-soft);
}

.shared-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 12px;
  margin-top: 5px;
  color: rgba(243, 236, 221, 0.76);
  font-size: 12.5px;
}

.shared-meta strong {
  color: #ffffff;
  font-weight: 700;
}

.shared-type {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.shared-type-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--sb-gold);
}

.shared-state {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 650;
}

.shared-state.is-done {
  background: rgba(89, 214, 152, 0.15);
  color: #b9f4d5;
}

.shared-desc {
  display: -webkit-box;
  max-width: 640px;
  margin: 13px 0 0;
  overflow: hidden;
  color: rgba(243, 236, 221, 0.86);
  font-size: 14.2px;
  line-height: 1.7;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.shared-official-desc {
  display: -webkit-box;
  max-width: 640px;
  margin: 7px 0 0;
  overflow: hidden;
  color: rgba(243, 236, 221, 0.7);
  font-size: 12.5px;
  line-height: 1.65;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.shared-invite {
  margin: 7px 0 0;
  color: rgba(243, 236, 221, 0.68);
  font-size: 12.5px;
  line-height: 1.65;
}

.shared-side {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  flex-shrink: 0;
}

.shared-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.shared-actions :deep(.sb-btn) {
  height: 40px;
  min-width: 96px;
  border-radius: 11px;
  font-size: 13px;
}

.shared-actions :deep(.sb-btn-primary) {
  border-color: transparent;
  background: linear-gradient(135deg, #ffe08c 0%, #f3b54a 55%, #e09a2e 100%);
  color: #1b1407;
  box-shadow: 0 8px 20px rgba(201, 155, 78, 0.24);
}

.shared-actions :deep(.sb-btn-primary:hover) {
  background: linear-gradient(135deg, #ffe7a3 0%, #f7c05a 55%, #e7a43a 100%);
  color: #1b1407;
}

.shared-actions :deep(.sb-btn-primary .app-icon) {
  color: #1b1407;
}

.shared-actions :deep(.sb-btn-soft) {
  height: 40px;
  border-color: rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.1);
  color: #f2eadb;
  opacity: 1;
}

.shared-actions :deep(.share-trigger) {
  min-width: 82px;
  border-color: rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #f2eadb;
}

.shared-actions :deep(.share-trigger:hover) {
  background: rgba(255, 255, 255, 0.15);
  color: #ffffff;
}

.shared-actions :deep(.shared-detail-btn) {
  min-width: 96px;
  border-color: rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #f2eadb;
  text-decoration: none;
}

.shared-actions :deep(.shared-detail-btn:hover) {
  background: rgba(255, 255, 255, 0.15);
  color: #ffffff;
}

.shared-actions :deep(.shared-detail-btn .app-icon) {
  color: inherit;
}

.shared-actions :slotted(.shared-owner-chip) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 40px;
  padding: 0 13px;
  border: 1px solid rgba(201, 155, 78, 0.3);
  border-radius: 11px;
  background: rgba(201, 155, 78, 0.14);
  color: #ead2a4;
  font-size: 12.5px;
  font-weight: 650;
  white-space: nowrap;
}

.shared-dismiss {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  padding: 0 8px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: rgba(243, 236, 221, 0.72);
  font-size: 12.5px;
  cursor: pointer;
  transition: color 0.18s ease, background 0.18s ease;
}

.shared-dismiss:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #ffffff;
}

.shared-dismiss.is-solid {
  height: 38px;
  padding: 0 16px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
}

.shared-error-copy {
  position: relative;
  z-index: 1;
  min-width: 0;
}

.shared-error-title {
  margin: 8px 0 0;
  color: #ffffff;
  font-size: 19px;
  font-weight: 750;
  letter-spacing: -0.02em;
}

.shared-error-desc {
  margin: 6px 0 0;
  color: rgba(243, 236, 221, 0.72);
  font-size: 13px;
  line-height: 1.65;
}

.shared-loading {
  position: relative;
  z-index: 1;
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}

.shared-skeleton {
  display: block;
  border-radius: 8px;
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.08) 25%,
    rgba(255, 255, 255, 0.17) 37%,
    rgba(255, 255, 255, 0.08) 63%
  );
  background-size: 400% 100%;
  animation: shared-shimmer 1.4s ease infinite;
}

.shared-skeleton-title {
  width: 190px;
  height: 20px;
  margin-top: 4px;
}

.shared-skeleton-line {
  width: 78%;
  height: 12px;
}

.shared-skeleton-line.is-short {
  width: 48%;
}

@keyframes shared-shimmer {
  0% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0 50%;
  }
}

@media (max-width: 760px) {
  .shared-spotlight {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
    margin-bottom: 14px;
    padding: 18px 16px 14px;
    border-radius: 20px;
  }

  .shared-orbit {
    top: -24px;
    right: -80px;
    width: 270px;
    opacity: 0.6;
  }

  .shared-heading {
    gap: 10px;
    margin-top: 10px;
  }

  .shared-mark {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    font-size: 18px;
  }

  .shared-repo {
    font-size: 18px;
  }

  .shared-desc {
    margin-top: 11px;
    font-size: 13.8px;
    line-height: 1.68;
  }

  .shared-invite {
    font-size: 12.5px;
    line-height: 1.62;
  }

  .shared-side {
    align-items: stretch;
    gap: 5px;
  }

  .shared-actions {
    flex-wrap: wrap;
    justify-content: stretch;
    gap: 8px;
  }

  .shared-actions :deep(.sb-btn) {
    height: 44px;
    min-width: 0;
    flex: 1 1 0;
    padding: 0 10px;
    font-size: 13.5px;
  }

  .shared-actions :deep(.sb-btn-primary) {
    flex: 1 1 100%;
  }

  .shared-actions :deep(.share-trigger) {
    flex: 1 1 0;
    width: auto;
  }

  .shared-actions :slotted(.shared-owner-chip) {
    height: 44px;
    flex: 1 1 100%;
    font-size: 13px;
  }

  .shared-dismiss {
    align-self: center;
    min-height: 40px;
    padding: 0 12px;
  }

  .shared-error-copy {
    width: 100%;
  }

  .shared-dismiss.is-solid {
    align-self: center;
    min-height: 42px;
  }
}

@media (max-width: 360px) {
  .shared-actions :deep(.sb-btn) {
    padding: 0 8px;
    font-size: 13px;
  }
}
</style>
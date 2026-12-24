<template>
  <section v-if="visible" class="guide-banner" aria-label="新手引导">
    <div class="guide-main">
      <div class="guide-intro">
        <span class="guide-kicker">
          <AppIcon name="sparkles" :size="13" />
          新手引导
        </span>
        <strong>第一次来星桥？四步看懂怎么互相点亮</strong>
      </div>

      <ol class="guide-steps">
        <li v-for="step in steps" :key="step.no">
          <span class="guide-step-no">{{ step.no }}</span>
          <div>
            <strong>{{ step.title }}</strong>
            <small>{{ step.desc }}</small>
          </div>
        </li>
      </ol>
    </div>

    <div class="guide-foot">
      <span>自己的项目不能自己帮点，点「分享给朋友」让朋友来帮你。</span>
      <div class="guide-actions">
        <button class="guide-more" type="button" @click="$emit('open')">
          查看完整帮助
          <AppIcon name="chevron-right" :size="14" />
        </button>
        <button
          class="guide-dismiss"
          type="button"
          aria-label="收起新手引导"
          title="收起后可在顶部「帮助」重新打开"
          @click="dismiss"
        >
          <AppIcon name="x" :size="14" />
        </button>
      </div>
    </div>
  </section>
</template>

<script>
const STORAGE_KEY = 'starbridge_guide_banner_dismissed_v1'

export default {
  name: 'GuideBanner',
  emits: ['open'],
  data() {
    return {
      visible: true,
      steps: [
        { no: '01', title: '登录账号', desc: 'GitHub 一键登录' },
        { no: '02', title: '帮点 Star / Fork', desc: '在广场点亮喜欢的项目' },
        { no: '03', title: '发布自己的仓库', desc: '免费发布并自动读取简介' },
        { no: '04', title: '分享与回赞', desc: '发给朋友，回赞提醒 1:1 回 Star' },
      ],
    }
  },
  mounted() {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === '1') {
        this.visible = false
      }
    } catch (err) {
      // 存储不可用时默认展示引导
    }
  },
  methods: {
    dismiss() {
      this.visible = false
      try {
        window.localStorage.setItem(STORAGE_KEY, '1')
      } catch (err) {
        // 存储不可用时只隐藏当前页面
      }
    },
  },
}
</script>

<style scoped>
.guide-banner {
  margin-bottom: 18px;
  padding: 16px 18px 13px;
  overflow: hidden;
  border: 1px solid #dfe6fb;
  border-radius: 18px;
  background: radial-gradient(
      260px 160px at 94% 0%,
      rgba(74, 118, 255, 0.12),
      transparent 72%
    ),
    linear-gradient(180deg, #fbfcff 0%, #f5f8ff 100%);
  box-shadow: var(--sb-shadow-sm);
}

.guide-main {
  display: flex;
  align-items: center;
  gap: 18px;
}

.guide-intro {
  flex-shrink: 0;
  width: 196px;
}

.guide-kicker {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 6px;
  color: var(--sb-primary);
  font-family: var(--sb-mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.guide-intro strong {
  display: block;
  color: var(--sb-ink);
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.5;
}

.guide-steps {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.guide-steps li {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  min-width: 0;
  padding: 8px 9px;
  border: 1px solid rgba(223, 230, 251, 0.9);
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.78);
}

.guide-step-no {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 7px;
  background: var(--sb-navy);
  color: var(--sb-gold);
  font-family: var(--sb-mono);
  font-size: 9.5px;
  font-weight: 700;
}

.guide-steps strong {
  display: block;
  margin-bottom: 2px;
  color: var(--sb-ink);
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.4;
}

.guide-steps small {
  display: block;
  color: var(--sb-muted);
  font-size: 11.5px;
  line-height: 1.45;
}

.guide-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 11px;
  padding-top: 10px;
  border-top: 1px dashed rgba(190, 201, 232, 0.7);
}

.guide-foot > span {
  color: var(--sb-faint);
  font-size: 11.5px;
  line-height: 1.5;
}

.guide-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.guide-more {
  display: inline-flex;
  align-items: center;
  gap: 1px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--sb-primary);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
}

.guide-more:hover {
  color: var(--sb-primary-ink);
}

.guide-dismiss {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--sb-faint);
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease;
}

.guide-dismiss:hover {
  color: var(--sb-ink);
  background: rgba(255, 255, 255, 0.9);
  border-color: var(--sb-line);
}

@media (max-width: 1100px) {
  .guide-main {
    align-items: flex-start;
    flex-direction: column;
    gap: 11px;
  }

  .guide-intro {
    width: auto;
  }
}

@media (max-width: 720px) {
  .guide-banner {
    margin-bottom: 14px;
    padding: 14px 14px 12px;
    border-radius: 16px;
  }

  .guide-steps {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
    width: 100%;
  }

  .guide-steps li {
    padding: 8px;
  }

  .guide-foot {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }

  .guide-actions {
    align-self: flex-end;
  }
}
</style>
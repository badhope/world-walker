<template>
  <section
    v-if="visible"
    class="guide-banner"
    :class="{ 'is-collapsed': collapsed }"
    aria-label="新手引导"
  >
    <div class="guide-main">
      <div class="guide-intro">
        <span class="guide-kicker">
          <AppIcon name="sparkles" :size="13" />
          新手引导
        </span>
        <strong>第一次来星桥？四步看懂怎么互相点亮</strong>
      </div>

      <button
        class="guide-toggle"
        type="button"
        :aria-expanded="String(!collapsed)"
        @click="collapsed = !collapsed"
      >
        {{ collapsed ? '展开四步' : '收起' }}
        <AppIcon
          name="chevron-down"
          :size="14"
          :class="{ 'is-open': !collapsed }"
        />
      </button>

      <ol v-show="!collapsed" class="guide-steps">
        <li v-for="step in steps" :key="step.no">
          <span class="guide-step-no">{{ step.no }}</span>
          <div>
            <strong>{{ step.title }}</strong>
            <small>{{ step.desc }}</small>
          </div>
        </li>
      </ol>
    </div>

    <div v-show="!collapsed" class="guide-foot">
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
      collapsed: false,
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
      this.collapsed = Boolean(
        window.matchMedia && window.matchMedia('(max-width: 720px)').matches,
      )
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
  border: 1px solid #e2d6c2;
  border-radius: 14px;
  background: radial-gradient(
      260px 150px at 96% 0%,
      rgba(201, 155, 78, 0.14),
      transparent 72%
    ),
    linear-gradient(180deg, #fbf7ee 0%, #f5efe3 100%);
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
  color: var(--sb-star-ink);
  font-family: var(--sb-mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.16em;
}

.guide-intro strong {
  display: block;
  color: var(--sb-ink);
  font-family: var(--sb-font-serif-cn);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.01em;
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
  border: 1px solid rgba(226, 216, 198, 0.9);
  border-radius: 9px;
  background: rgba(253, 251, 245, 0.74);
}

.guide-step-no {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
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
  border-top: 1px dashed rgba(201, 191, 172, 0.7);
}

.guide-foot > span {
  color: var(--sb-faint);
  font-size: 11.5px;
  line-height: 1.5;
}

.guide-toggle {
  display: none;
}

.guide-toggle :deep(svg) {
  transition: transform 0.18s ease;
}

.guide-toggle :deep(svg.is-open) {
  transform: rotate(180deg);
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
  background: rgba(253, 251, 245, 0.9);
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
    margin-bottom: 12px;
    padding: 13px 14px 12px;
    border-radius: 12px;
  }

  .guide-banner.is-collapsed {
    padding: 11px 14px;
  }

  .guide-main {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 10px;
  }

  .guide-intro {
    flex: 1;
    width: auto;
    min-width: 0;
  }

  .guide-kicker {
    margin-bottom: 3px;
  }

  .guide-intro strong {
    font-size: 13px;
    line-height: 1.45;
  }

  .guide-toggle {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
    height: 30px;
    padding: 0 10px;
    border: 1px solid #e7dcc9;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.86);
    color: var(--sb-primary);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 700;
    cursor: pointer;
  }

  .guide-steps {
    flex-basis: 100%;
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
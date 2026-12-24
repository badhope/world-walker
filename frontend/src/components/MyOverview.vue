<template>
  <section v-if="summary" class="my-overview" aria-label="我的互助总览">
    <div class="ov-stat">
      <span class="ov-label">已发布仓库</span>
      <strong class="ov-value">{{ count(summary.cardCount) }}</strong>
      <small class="ov-sub">
        平台获星 {{ count(summary.platformStars) }} · Fork {{ count(summary.platformForks) }}
      </small>
    </div>

    <div class="ov-stat">
      <span class="ov-label">
        <AppIcon name="star-filled" :size="12" />
        收到帮点
      </span>
      <strong class="ov-value">{{ count(summary.receivedStars) }}</strong>
      <small class="ov-sub">本站伙伴帮你点的 Star</small>
    </div>

    <div class="ov-stat">
      <span class="ov-label">
        <AppIcon name="fork" :size="12" />
        收到 Fork
      </span>
      <strong class="ov-value">{{ count(summary.receivedForks) }}</strong>
      <small class="ov-sub">本站伙伴帮你 Fork 的次数</small>
    </div>

    <button
      class="ov-stat ov-action"
      type="button"
      aria-label="查看我帮过的项目记录"
      @click="openHistory"
    >
      <span class="ov-label">
        我帮过的项目
        <span class="ov-link">
          查看记录
          <AppIcon name="chevron-right" :size="13" />
        </span>
      </span>
      <strong class="ov-value">{{ totalGiven }}</strong>
      <small class="ov-sub">
        帮点 {{ count(summary.givenStars) }} · Fork {{ count(summary.givenForks) }}
      </small>
    </button>

    <ActivityDialog ref="activity" @browse="$emit('browse')" />
  </section>
</template>

<script>
import ActivityDialog from '@/components/ActivityDialog.vue'

export default {
  name: 'MyOverview',
  components: { ActivityDialog },
  props: {
    summary: {
      type: Object,
      default: null,
    },
  },
  emits: ['browse'],
  computed: {
    totalGiven() {
      if (!this.summary) return 0
      return this.count(this.summary.givenStars) + this.count(this.summary.givenForks)
    },
  },
  methods: {
    count(value) {
      return Number(value) || 0
    },
    openHistory() {
      this.$refs.activity?.open()
    },
  },
}
</script>

<style scoped>
.my-overview {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0;
  margin-bottom: 16px;
  overflow: hidden;
  border: 1px solid var(--sb-line);
  border-radius: 18px;
  background: radial-gradient(
      320px 140px at 96% 0%,
      rgba(201, 155, 78, 0.09),
      transparent 72%
    ),
    var(--sb-surface);
  box-shadow: var(--sb-shadow-card);
}

.ov-stat {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  min-width: 0;
  padding: 15px 18px 14px;
  border: 0;
  border-left: 1px solid var(--sb-line);
  border-radius: 0;
  background: transparent;
  color: inherit;
  font-family: inherit;
  text-align: left;
}

.ov-stat:first-child {
  border-left: 0;
}

.ov-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  width: 100%;
  color: var(--sb-muted);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.4;
}

.ov-label :deep(svg) {
  flex-shrink: 0;
  color: var(--sb-star);
}

.ov-value {
  color: var(--sb-ink);
  font-family: var(--sb-mono);
  font-size: 25px;
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1.15;
}

.ov-sub {
  max-width: 100%;
  overflow: hidden;
  color: var(--sb-muted);
  font-size: 12.5px;
  line-height: 1.48;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ov-action {
  cursor: pointer;
  transition: background 0.16s ease;
}

.ov-action:hover {
  background: #fbf7ee;
}

.ov-action:focus-visible {
  outline: 2px solid rgba(31, 63, 110, 0.35);
  outline-offset: -2px;
}

.ov-link {
  display: inline-flex;
  align-items: center;
  gap: 0;
  margin-left: auto;
  color: var(--sb-primary);
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
}

@media (max-width: 860px) {
  .my-overview {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    overflow: visible;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

  .ov-stat {
    padding: 13px 14px 12px;
    border: 1px solid var(--sb-line);
    border-radius: 15px;
    background: var(--sb-surface);
    box-shadow: var(--sb-shadow-sm);
  }

  .ov-stat:nth-child(2) {
    border-left: 1px solid var(--sb-line);
  }

  .ov-value {
    font-size: 23px;
  }

  .ov-sub {
    white-space: normal;
  }
}
</style>
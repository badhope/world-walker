<template>
  <el-dialog
    v-model="visible"
    class="sb-dialog policy-dialog"
    width="min(660px, 92vw)"
    align-center
    append-to-body
    :show-close="false"
  >
    <template #header>
      <div class="dialog-head">
        <div>
          <span class="dialog-kicker">星桥 · 共处之道</span>
          <h2 class="dialog-title">使用公约与免责声明</h2>
        </div>
        <button
          class="dialog-close"
          type="button"
          aria-label="关闭使用公约与免责声明"
          @click="visible = false"
        >
          <AppIcon name="x" :size="17" />
        </button>
      </div>
    </template>

    <div class="policy-body">
      <p class="policy-lead">
        星桥想做的，是让认真做东西的人彼此看见，不是把 Star 变成数字游戏。
      </p>

      <section class="policy-section">
        <h3><span>01</span> 我们倡导</h3>
        <ul>
          <li>只给读过、用过、真心认可的项目点 Star；回赞是礼貌，不是债务。</li>
          <li>
            点完 Star 后，若有余力，去对方仓库提个 issue、补段文档、修个小 bug，送一个
            PR——这比一颗星走得更远。
          </li>
        </ul>
      </section>

      <section class="policy-section">
        <h3><span>02</span> 请不要做</h3>
        <ul>
          <li>不用脚本、群控、互赞群或重复账号批量刷 Star，不买卖 Star、互赞次数或榜单排名。</li>
          <li>不发布非公开仓库、侵权内容或虚构项目，不绕过站内限额与平台规则。</li>
        </ul>
      </section>

      <section class="policy-section policy-pace">
        <h3><span>03</span> 帮点节奏与风控护栏</h3>
        <p>
          为降低账号被 GitHub / Gitee 风控的风险，星桥目前限制：每个账号每自然日（北京时间
          0 点重置）最多帮点 <strong>15</strong> 个 Star，每分钟最多 <strong>5</strong>
          次，两次帮点之间至少间隔 <strong>3</strong> 秒。限额用于保守护栏，不代表平台安全的承诺。
        </p>
        <p>
          即使没有触发星桥限额，GitHub / Gitee 仍可能依据自身规则限制账号；请不要在站外或手动连续快速点
          Star。
        </p>
      </section>

      <section class="policy-section">
        <h3><span>04</span> 免责声明</h3>
        <ul>
          <li>
            星桥是独立的第三方开源项目，与 GitHub、Gitee
            没有隶属、合作或代理关系；Star / Fork 通过你的授权真实发起。
          </li>
          <li>
            项目简介、README、代码、许可证等由作者或第三方平台提供，星桥不保证其准确、安全、可用或合规；使用前请自行审查。
          </li>
          <li>
            因违反平台规则、账号受限、数据丢失或使用第三方仓库造成的损失，星桥与维护者不承担赔偿或连带责任。
          </li>
          <li>如不同意本公约，请停止使用登录、发布与帮点功能。</li>
        </ul>
      </section>

      <div class="policy-foot">
        <p>继续使用即视为你已阅读并同意以上约定。</p>
        <button class="sb-btn sb-btn-primary sb-btn-sm" type="button" @click="visible = false">
          我知道了
        </button>
      </div>
    </div>
  </el-dialog>
</template>

<script>
import bus from '@/lib/bus.js'

export default {
  name: 'PolicyDialog',
  data() {
    return {
      visible: false,
    }
  },
  mounted() {
    bus.on('openPolicy', this.open)
  },
  beforeUnmount() {
    bus.off('openPolicy', this.open)
  },
  methods: {
    open() {
      this.visible = true
    },
  },
}
</script>

<style scoped>
.policy-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-height: min(72vh, 640px);
  overflow-y: auto;
  padding-right: 4px;
  overscroll-behavior: contain;
}

.policy-lead {
  margin: 0;
  color: var(--sb-ink);
  font-family: var(--sb-font-serif-cn);
  font-size: 15px;
  line-height: 1.7;
}

.policy-section {
  padding-top: 14px;
  border-top: 1px solid var(--sb-line);
}

.policy-section h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 8px;
  color: var(--sb-ink);
  font-family: var(--sb-font-serif-cn);
  font-size: 14.5px;
  font-weight: 600;
}

.policy-section h3 span {
  color: var(--sb-star);
  font-family: var(--sb-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.policy-section ul {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding-left: 18px;
  color: var(--sb-muted);
  font-size: 13px;
  line-height: 1.7;
}

.policy-section li::marker {
  color: var(--sb-star);
}

.policy-section p {
  margin: 0 0 6px;
  color: var(--sb-muted);
  font-size: 13px;
  line-height: 1.7;
}

.policy-section p:last-child {
  margin-bottom: 0;
}

.policy-pace strong {
  color: var(--sb-star-ink);
  font-weight: 700;
}

.policy-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid var(--sb-line);
}

.policy-foot p {
  margin: 0;
  color: var(--sb-faint);
  font-size: 12px;
  line-height: 1.55;
}

@media (max-width: 520px) {
  .policy-foot {
    flex-direction: column;
    align-items: stretch;
  }

  .policy-foot .sb-btn {
    width: 100%;
  }
}
</style>
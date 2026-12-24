import { getSharedCard } from '@/api/api'
import { goLogin, isLogin } from '@/api/login'

/**
 * 分享链接落地逻辑：/ 或 /#/?card=<id> 中读取 card 查询参数并展示在列表上方。
 * 桌面端与移动端视图共用，避免两套页面行为不一致。
 */
export const sharedLandingMixin = {
  data() {
    return {
      sharedCard: null,
      sharedLoading: false,
      sharedError: '',
      sharedOwner: false,
      sharedRequestSeq: 0,
    }
  },
  computed: {
    sharedLoggedIn() {
      return this.sharedCard
        ? isLogin(this.sharedCard.type || 'GitHub')
        : false
    },
  },
  watch: {
    '$route.query.card'(value) {
      this.loadSharedCard(value)
    },
  },
  mounted() {
    this.loadSharedCard(this.$route.query.card)
  },
  beforeUnmount() {
    this.sharedRequestSeq += 1
  },
  methods: {
    async loadSharedCard(rawId) {
      const seq = ++this.sharedRequestSeq
      this.sharedCard = null
      this.sharedError = ''
      this.sharedOwner = false
      this.sharedLoading = false

      const id = Array.isArray(rawId) ? rawId[0] : rawId
      const text = typeof id === 'string' ? id.trim() : ''
      if (!/^\d+$/.test(text) || Number(text) <= 0) {
        return
      }

      const rawType = Array.isArray(this.$route.query.type)
        ? this.$route.query.type[0]
        : this.$route.query.type
      const type = rawType === 'Gitee' || rawType === 'GitHub' ? rawType : 'GitHub'

      this.sharedLoading = true
      const res = await getSharedCard(type, text)
      if (seq !== this.sharedRequestSeq) return

      this.sharedLoading = false
      if (res.card) {
        this.sharedCard = res.card
        this.sharedOwner = Boolean(res.card.isOwner)
      } else {
        this.sharedError =
          res.error || '这个分享链接里的仓库不存在或已被删除。'
      }
    },
    dismissShared() {
      this.sharedCard = null
      this.sharedError = ''
      this.sharedOwner = false
      this.sharedLoading = false
      this.sharedRequestSeq += 1

      if (this.$route.query.card !== undefined || this.$route.query.type !== undefined) {
        const query = { ...this.$route.query }
        delete query.card
        delete query.type
        this.$router.replace({ path: this.$route.path, query }).catch(() => {})
      }
    },
    loginShared() {
      goLogin(this.sharedCard?.type || 'GitHub')
    },
    patchSharedCard(info = {}) {
      if (!this.sharedCard || this.sharedCard.id !== info.cardId) return
      if (info.starCount !== undefined) this.sharedCard.starCount = info.starCount
      if (info.starred) this.sharedCard.starred = true
      if (info.forkCount !== undefined) this.sharedCard.forkCount = info.forkCount
      if (info.forked) this.sharedCard.forked = true
    },
  },
}
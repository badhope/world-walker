<template>
  <el-drawer
    v-model="dialogVisible"
    direction="rtl"
    size="82%"
    append-to-body
    :with-header="false"
    class="sb-drawer"
  >
    <div class="drawer-body">
      <div class="drawer-top">
        <span class="drawer-caption">账户菜单</span>
        <button
          class="drawer-close"
          type="button"
          aria-label="关闭账户菜单"
          @click="dialogVisible = false"
        >
          <AppIcon name="x" :size="17" />
        </button>
      </div>

      <div class="drawer-profile">
        <img
          v-if="userIcon"
          class="drawer-avatar"
          :src="userIcon"
          alt=""
          referrerpolicy="no-referrer"
          @error="userIcon = ''"
        />
        <span v-else class="drawer-avatar drawer-avatar-fallback">{{ initial }}</span>
        <div class="drawer-profile-text">
          <h2>{{ userName || '开发者' }}</h2>
          <p>
            <span class="drawer-platform-dot" :class="type.toLowerCase()"></span>
            {{ type }} 账号 · 已登录
          </p>
        </div>
      </div>

      <div class="drawer-mutual">
        <span class="drawer-mutual-icon"><AppIcon name="star-filled" :size="15" /></span>
        <div>
          <strong>互相点亮，有来有往</strong>
          <span>免费发布仓库 · 谁帮过你，就在回赞提醒里</span>
        </div>
      </div>

      <nav class="drawer-nav" aria-label="仓库导航">
        <button
          class="drawer-link"
          :class="{ active: active !== 'myrepo' }"
          type="button"
          @click="handleRepo"
        >
          <span class="drawer-link-icon"><AppIcon name="compass" :size="18" /></span>
          <span class="drawer-link-text">项目广场</span>
          <AppIcon name="chevron-right" :size="16" class="drawer-chevron" />
        </button>
        <button
          class="drawer-link"
          :class="{ active: active === 'myrepo' }"
          type="button"
          @click="handleMyRepo"
        >
          <span class="drawer-link-icon"><AppIcon name="user" :size="18" /></span>
          <span class="drawer-link-text">我的仓库</span>
          <AppIcon name="chevron-right" :size="16" class="drawer-chevron" />
        </button>
        <button class="drawer-link" type="button" @click="openHelp">
          <span class="drawer-link-icon"><AppIcon name="help" :size="18" /></span>
          <span class="drawer-link-text">使用帮助与引导</span>
          <AppIcon name="chevron-right" :size="16" class="drawer-chevron" />
        </button>
        <button class="drawer-link" type="button" @click="openShare">
          <span class="drawer-link-icon"><AppIcon name="share" :size="18" /></span>
          <span class="drawer-link-text">分享星桥给朋友</span>
          <AppIcon name="chevron-right" :size="16" class="drawer-chevron" />
        </button>
      </nav>

      <div class="drawer-foot">
        <div class="drawer-signature">
          <BrandMark :size="20" />
          <span>StarBridge · 星点成桥</span>
        </div>
        <a
          v-if="repoUrl"
          class="drawer-repo-link"
          :href="repoUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          <AppIcon name="github" :size="16" />
          <span>本站已开源 · StarBridge</span>
          <AppIcon name="arrow-up-right" :size="14" />
        </a>
        <span v-else class="drawer-repo-note">Based on EachStar · GPL-3.0</span>

        <button class="drawer-logout" type="button" @click="logout">
          <AppIcon name="logout" :size="17" />
          退出登录
        </button>
      </div>
    </div>
  </el-drawer>

  <ShareDialog ref="shareDialog" />
</template>

<script>
import bus from '@/lib/bus.js'
import BrandMark from '@/components/BrandMark.vue'
import ShareDialog from '@/components/ShareDialog.vue'
import { getUserType, getUser } from '@/api/login.js'
import { userLogout } from '@/api/api'
import { logoutConfirm } from '@/lib/confirm.js'
import { siteConfig } from '@/config.js'
import { getSiteShareMeta } from '@/lib/share.js'
import { avatarUrl } from '@/lib/avatar.js'

export default {
  components: { BrandMark, ShareDialog },
  props: {
    active: {
      type: String,
      default: 'repo',
    },
  },
  data() {
    return {
      dialogVisible: false,
      type: getUserType(),
      userName: getUser().name,
      userIcon: avatarUrl(getUser().avatar),
      repoUrl: siteConfig.repoUrl,
    }
  },
  computed: {
    initial() {
      return (this.userName || 'S').trim().charAt(0).toUpperCase()
    },
  },
  mounted() {
    bus.on('afterUpdated', this.fetchData)
  },
  beforeUnmount() {
    bus.off('afterUpdated', this.fetchData)
  },
  methods: {
    open() {
      this.dialogVisible = true
    },
    fetchData() {
      this.type = getUserType()
      this.userName = getUser().name
      this.userIcon = avatarUrl(getUser().avatar)
    },
    async logout() {
      if (await logoutConfirm()) {
        userLogout(getUserType())
      }
    },
    handleRepo() {
      bus.emit('updateCard', { myrepo: false })
      this.dialogVisible = false
    },
    handleMyRepo() {
      bus.emit('updateCard', { myrepo: true })
      this.dialogVisible = false
    },
    openHelp() {
      this.dialogVisible = false
      bus.emit('openHelp')
    },
    openShare() {
      this.dialogVisible = false
      this.$refs.shareDialog.open(getSiteShareMeta())
    },
  },
}
</script>

<style scoped>
.drawer-body {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 18px 18px calc(20px + env(safe-area-inset-bottom, 0px));
  background: var(--sb-surface);
}

.drawer-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;
}

.drawer-caption {
  color: var(--sb-muted);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.drawer-close {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 1px solid var(--sb-line);
  border-radius: 10px;
  background: var(--sb-surface);
  color: var(--sb-muted);
}

.drawer-close:active {
  background: #f2ede3;
}

.drawer-profile {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}

.drawer-avatar {
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  border-radius: 50%;
  object-fit: cover;
  background: var(--sb-primary-soft);
}

.drawer-avatar-fallback {
  display: grid;
  place-items: center;
  color: var(--sb-primary-ink);
  font-size: 20px;
  font-weight: 700;
}

.drawer-profile-text {
  min-width: 0;
}

.drawer-profile-text h2 {
  margin: 0;
  overflow: hidden;
  color: var(--sb-ink);
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.drawer-profile-text p {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 4px 0 0;
  color: var(--sb-muted);
  font-size: 12px;
}

.drawer-platform-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #101828;
}

.drawer-platform-dot.gitee {
  background: #b23a33;
}

.drawer-mutual {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 22px;
  padding: 12px 13px;
  border: 1px solid #f0dfc0;
  border-radius: 14px;
  background: linear-gradient(135deg, #fffaf0 0%, #f7ecd8 100%);
}

.drawer-mutual-icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 10px;
  background: #fffdf8;
  color: var(--sb-star);
  box-shadow: 0 1px 3px rgba(158, 104, 8, 0.12);
}

.drawer-mutual div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.drawer-mutual strong {
  color: var(--sb-star-ink);
  font-size: 13px;
  font-weight: 700;
}

.drawer-mutual span:not(.drawer-mutual-icon) {
  color: #7a5a24;
  font-size: 12px;
  line-height: 1.48;
}

.drawer-nav {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.drawer-link {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  height: 48px;
  padding: 0 10px;
  border: 1px solid transparent;
  border-radius: 13px;
  background: transparent;
  color: var(--sb-text);
  font-size: 14px;
  font-weight: 600;
  text-align: left;
  transition: background 0.18s ease, border-color 0.18s ease,
    color 0.18s ease;
}

.drawer-link:active {
  background: #f2ede3;
}

.drawer-link.active {
  border-color: transparent;
  background: linear-gradient(180deg, #172842 0%, var(--sb-navy) 100%);
  color: #ffffff;
  box-shadow: 0 8px 18px -10px rgba(16, 27, 49, 0.55);
}

.drawer-link-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border-radius: 10px;
  background: #ece6d9;
  color: var(--sb-text);
}

.drawer-link.active .drawer-link-icon {
  background: rgba(255, 255, 255, 0.1);
  color: var(--sb-gold);
  box-shadow: none;
}

.drawer-link-text {
  flex: 1;
}

.drawer-chevron {
  color: var(--sb-faint);
}

.drawer-link.active .drawer-chevron {
  color: rgba(255, 255, 255, 0.45);
}

.drawer-foot {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: auto;
  padding-top: 20px;
}

.drawer-signature {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 4px 2px;
  color: var(--sb-text);
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.drawer-repo-link,
.drawer-repo-note {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 4px;
  color: var(--sb-muted);
  font-size: 12.5px;
  line-height: 1.45;
}

.drawer-repo-link span {
  flex: 1;
}

.drawer-logout {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  width: 100%;
  height: 44px;
  padding: 0 14px;
  border: 1px solid #e6c3b9;
  border-radius: 12px;
  background: #fbf2ee;
  color: var(--sb-danger);
  font-size: 13.5px;
  font-weight: 600;
  transition: background 0.18s ease;
}

.drawer-logout:active {
  background: var(--sb-danger-soft);
}
</style>
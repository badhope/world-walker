<template>
  <div class="user-area">
    <Login v-if="!userName" />

    <template v-else>
      <el-dropdown
        trigger="click"
        placement="bottom-end"
        popper-class="sb-dropdown"
        @command="handleCommand"
      >
        <button class="user-trigger" type="button" aria-label="账户菜单">
          <img
            v-if="userIcon"
            class="user-avatar"
            :src="userIcon"
            alt=""
            referrerpolicy="no-referrer"
            @error="userIcon = ''"
          />
          <span v-else class="user-avatar user-avatar-fallback">{{ initial }}</span>
          <span class="user-name">{{ userName }}</span>
          <AppIcon name="chevron-down" :size="14" class="user-chevron" />
        </button>
        <template #dropdown>
          <div class="user-summary">
            <img
              v-if="userIcon"
              class="user-summary-avatar"
              :src="userIcon"
              alt=""
              referrerpolicy="no-referrer"
              @error="userIcon = ''"
            />
            <span v-else class="user-summary-avatar user-avatar-fallback">{{ initial }}</span>
            <div class="user-summary-text">
              <strong>{{ userName }}</strong>
              <small>{{ type }} 账号</small>
            </div>
          </div>
          <el-dropdown-menu>
            <el-dropdown-item command="myrepo" divided>
              <AppIcon name="user" :size="16" />
              我的仓库
            </el-dropdown-item>
            <el-dropdown-item command="help">
              <AppIcon name="help" :size="16" />
              帮助与引导
            </el-dropdown-item>
            <el-dropdown-item command="logout" divided class="sb-dropdown-danger">
              <AppIcon name="logout" :size="16" />
              退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </template>
  </div>
</template>

<script>
import bus from '@/lib/bus.js'
import { getUserType, getUser } from '@/api/login.js'
import Login from '@/desktop/button/login.vue'
import { userLogout } from '@/api/api.js'
import { logoutConfirm } from '@/lib/confirm.js'
import { avatarUrl } from '@/lib/avatar.js'

export default {
  components: { Login },
  data() {
    return {
      type: getUserType(),
      userName: getUser().name,
      userIcon: avatarUrl(getUser().avatar),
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
    fetchData() {
      this.type = getUserType()
      this.userName = getUser().name
      this.userIcon = avatarUrl(getUser().avatar)
    },
    handleCommand(command) {
      if (command === 'myrepo') {
        bus.emit('updateCard', { myrepo: true })
      } else if (command === 'help') {
        bus.emit('openHelp')
      } else if (command === 'logout') {
        this.logout()
      }
    },
    async logout() {
      if (await logoutConfirm()) {
        userLogout(getUserType())
      }
    },
  },
}
</script>

<style scoped>
.user-area {
  display: flex;
  align-items: center;
}

.user-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 8px 0 5px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: transparent;
  transition: background 0.18s ease, border-color 0.18s ease;
}

.user-trigger:hover {
  border-color: var(--sb-line);
  background: var(--sb-surface);
}

.user-avatar {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: 50%;
  object-fit: cover;
  background: var(--sb-primary-soft);
}

.user-avatar-fallback {
  display: grid;
  place-items: center;
  color: var(--sb-primary-ink);
  font-size: 13px;
  font-weight: 700;
}

.user-name {
  max-width: 108px;
  overflow: hidden;
  color: var(--sb-ink);
  font-size: 13.5px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-chevron {
  color: var(--sb-faint);
}

.user-summary {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px 10px;
  min-width: 190px;
}

.user-summary-avatar {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border-radius: 50%;
  object-fit: cover;
  background: var(--sb-primary-soft);
}

.user-summary-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.user-summary-text strong {
  overflow: hidden;
  color: var(--sb-ink);
  font-size: 13.5px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-summary-text small {
  color: var(--sb-faint);
  font-size: 11.5px;
}

@media (max-width: 1020px) {
  .user-name {
    display: none;
  }
}
</style>
<template>
  <UserDialog ref="dialog" :active="active" />
  <button
    class="avatar-btn"
    type="button"
    aria-label="打开账户菜单"
    @click="open"
  >
    <img v-if="avatar" :src="avatar" alt="" referrerpolicy="no-referrer" @error="avatar = ''" />
    <span v-else>{{ initial }}</span>
  </button>
</template>

<script>
import bus from '@/lib/bus.js'
import UserDialog from '@/mobile/dialog/user_dialog.vue'
import { getUser } from '@/api/login.js'
import { avatarUrl } from '@/lib/avatar.js'

export default {
  props: {
    active: {
      type: String,
      default: 'repo',
    },
  },
  data() {
    return {
      userName: getUser().name,
      avatar: avatarUrl(getUser().avatar),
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
      const user = getUser()
      this.userName = user.name
      this.avatar = avatarUrl(user.avatar)
    },
    open() {
      this.$refs.dialog.open()
    },
  },
  components: { UserDialog },
}
</script>

<style scoped>
.avatar-btn {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--sb-line);
  border-radius: 50%;
  background: var(--sb-primary-soft);
  color: var(--sb-primary-ink);
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  box-shadow: var(--sb-shadow-sm);
}

.avatar-btn img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
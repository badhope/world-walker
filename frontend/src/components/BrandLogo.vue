<template>
  <button
    class="brand"
    :class="{ 'brand-compact': compact }"
    type="button"
    aria-label="StarBridge 星桥"
    @click="goStarBridge"
  >
    <BrandMark :size="compact ? 28 : 32" class="brand-mark" />
    <span class="brand-name">StarBridge</span>
    <span v-if="!compact" class="brand-sub">星桥</span>
  </button>
</template>

<script>
import BrandMark from '@/components/BrandMark.vue'
import { goStarBridge } from '@/config.js'

export default {
  name: 'BrandLogo',
  components: { BrandMark },
  props: {
    compact: {
      type: Boolean,
      default: false,
    },
  },
  methods: {
    goStarBridge,
  },
}
</script>

<style scoped>
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--sb-ink);
  white-space: nowrap;
  border-radius: 10px;
}
.brand-mark {
  filter: drop-shadow(0 2px 4px rgba(16, 27, 49, 0.24));
  transition: transform 0.2s ease;
}
.brand:hover .brand-mark {
  transform: translateY(-1px) rotate(-3deg);
}
.brand:hover .brand-name {
  color: var(--sb-primary);
}
.brand-name {
  font-family: var(--sb-font-display);
  font-size: 19px;
  font-weight: 600;
  letter-spacing: 0.005em;
  transition: color 0.18s ease;
}
.brand-sub {
  margin-left: -2px;
  padding-left: 9px;
  border-left: 1px solid rgba(201, 155, 78, 0.72);
  font-family: var(--sb-font-serif-cn);
  font-size: 11.5px;
  font-weight: 500;
  letter-spacing: 0.2em;
  color: var(--sb-muted);
  line-height: 1.2;
}
.brand-compact {
  gap: 8px;
}
.brand-compact .brand-name {
  font-size: 17px;
}
</style>
<template>
  <section class="plaza-tools" aria-label="搜索与排序项目">
    <div class="search-field">
      <AppIcon name="search" :size="17" class="search-icon" />
      <input
        v-model="keyword"
        class="search-input"
        type="text"
        inputmode="search"
        enterkeyhint="search"
        autocomplete="off"
        aria-label="搜索项目、作者、语言或关键词"
        placeholder="搜索项目、作者、语言或关键词"
        @input="onInput"
        @keyup.enter="onEnter"
      />
      <button
        v-if="keyword"
        class="search-clear"
        type="button"
        aria-label="清空搜索"
        title="清空搜索"
        @click="clear"
      >
        <AppIcon name="x" :size="13" />
      </button>
    </div>

    <div class="sort-switch" role="group" aria-label="排序方式">
      <button
        v-for="item in sortOptions"
        :key="item.value"
        class="sort-option"
        :class="{ active: sort === item.value }"
        type="button"
        :aria-pressed="sort === item.value"
        @click="chooseSort(item.value)"
      >
        {{ item.label }}
      </button>
    </div>
  </section>
</template>

<script>
export default {
  name: 'PlazaTools',
  props: {
    query: {
      type: String,
      default: '',
    },
    sort: {
      type: String,
      default: 'active',
    },
  },
  emits: ['search', 'sort-change'],
  data() {
    return {
      keyword: this.query,
      timer: null,
      sortOptions: [
        { value: 'active', label: '最近活跃' },
        { value: 'stars', label: '帮点最多' },
        { value: 'forks', label: 'Fork 最多' },
      ],
    }
  },
  watch: {
    query(value) {
      if (value !== String(this.keyword || '').trim()) {
        this.keyword = value
      }
    },
  },
  beforeUnmount() {
    if (this.timer) clearTimeout(this.timer)
  },
  methods: {
    onInput() {
      if (this.timer) clearTimeout(this.timer)
      this.timer = setTimeout(() => {
        this.timer = null
        this.submit()
      }, 320)
    },
    onEnter() {
      if (this.timer) {
        clearTimeout(this.timer)
        this.timer = null
      }
      this.submit()
    },
    submit() {
      const next = String(this.keyword || '').trim()
      if (next !== this.query) {
        this.$emit('search', next)
      }
    },
    clear() {
      if (this.timer) {
        clearTimeout(this.timer)
        this.timer = null
      }
      this.keyword = ''
      if (this.query) {
        this.$emit('search', '')
      }
    },
    chooseSort(value) {
      if (value !== this.sort) {
        this.$emit('sort-change', value)
      }
    },
  },
}
</script>

<style scoped>
.plaza-tools {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 17px;
}

.search-field {
  display: flex;
  align-items: center;
  gap: 9px;
  flex: 1;
  min-width: 0;
  height: 46px;
  padding: 0 12px 0 14px;
  border: 1px solid var(--sb-line);
  border-radius: 14px;
  background: linear-gradient(180deg, #fffdf8 0%, var(--sb-surface) 100%);
  box-shadow: var(--sb-shadow-sm);
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.search-field:focus-within {
  border-color: rgba(31, 63, 110, 0.78);
  box-shadow: 0 0 0 3px rgba(31, 63, 110, 0.12);
}

.search-icon {
  flex-shrink: 0;
  color: var(--sb-faint);
}

.search-field:focus-within .search-icon {
  color: var(--sb-primary);
}

.search-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--sb-ink);
  font-size: 14.5px;
  line-height: 1.4;
}

.search-input::placeholder {
  color: var(--sb-faint);
}

.search-clear {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #ece6d9;
  color: var(--sb-muted);
  cursor: pointer;
}

.search-clear:hover {
  color: var(--sb-ink);
  background: #ebe3d4;
}

.sort-switch {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
  padding: 4px;
  border: 1px solid rgba(226, 219, 204, 0.7);
  border-radius: 14px;
  background: #ece6d9;
}

.sort-option {
  height: 38px;
  padding: 0 14px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--sb-muted);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
}

.sort-option:hover:not(.active) {
  color: var(--sb-ink);
}

.sort-option.active {
  color: var(--sb-ink);
  background: linear-gradient(180deg, #fffdf8 0%, var(--sb-surface) 100%);
  box-shadow: 0 1px 2px rgba(16, 27, 49, 0.1), 0 5px 12px -7px rgba(16, 27, 49, 0.4);
}

@media (max-width: 720px) {
  .plaza-tools {
    align-items: stretch;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 14px;
  }

  .search-field {
    flex: none;
    width: 100%;
    height: 44px;
    border-radius: 13px;
  }

  .search-input {
    font-size: 16px;
  }

  .sort-switch {
    width: 100%;
  }

  .sort-option {
    flex: 1;
    height: 36px;
    padding: 0 8px;
    font-size: 13px;
  }
}

/* ===== 子夜星图主题：悬浮玻璃搜索与金色排序 ===== */
.plaza-tools {
  gap: 12px;
  margin-bottom: 20px;
}

.search-field {
  height: 52px;
  padding: 0 14px 0 16px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(16, 42, 69, 0.74) 0%, rgba(8, 25, 43, 0.78) 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 16px 34px -22px rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}

.search-field:focus-within {
  border-color: rgba(243, 181, 74, 0.62);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.09),
    0 0 0 3px rgba(243, 181, 74, 0.14),
    0 18px 36px -22px rgba(0, 0, 0, 0.8);
}

.search-icon {
  color: var(--sb-gold);
  filter: drop-shadow(0 0 5px rgba(243, 181, 74, 0.42));
}

.search-field:focus-within .search-icon {
  color: #ffe1a2;
}

.search-input {
  color: var(--sb-sky-ink);
  font-size: 15px;
}

.search-input::placeholder {
  color: var(--sb-sky-faint);
}

.search-clear {
  background: rgba(255, 255, 255, 0.1);
  color: var(--sb-sky-muted);
}

.search-clear:hover {
  color: #fff8e8;
  background: rgba(255, 255, 255, 0.17);
}

.sort-switch {
  gap: 3px;
  padding: 5px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 16px;
  background: rgba(9, 27, 46, 0.72);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 16px 34px -22px rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}

.sort-option {
  height: 40px;
  padding: 0 15px;
  border-radius: 11px;
  color: var(--sb-sky-muted);
  font-weight: 650;
}

.sort-option:hover:not(.active) {
  color: #fff7e8;
  background: rgba(255, 255, 255, 0.055);
}

.sort-option.active {
  color: #1a1407;
  background: linear-gradient(135deg, #ffe5a8 0%, var(--sb-gold) 58%, #df9726 100%);
  box-shadow: var(--sb-shadow-gold);
}

@media (max-width: 720px) {
  .plaza-tools {
    gap: 8px;
    margin-bottom: 15px;
  }
  .search-field {
    height: 48px;
    border-radius: 14px;
  }
  .sort-switch {
    gap: 3px;
    padding: 4px;
    border-radius: 14px;
  }
  .sort-option {
    height: 37px;
    border-radius: 10px;
  }
}
</style>
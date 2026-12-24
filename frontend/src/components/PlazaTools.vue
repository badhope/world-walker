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
  margin-bottom: 16px;
}

.search-field {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
  height: 44px;
  padding: 0 12px 0 13px;
  border: 1px solid var(--sb-line);
  border-radius: 14px;
  background: var(--sb-surface);
  box-shadow: var(--sb-shadow-sm);
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.search-field:focus-within {
  border-color: var(--sb-primary);
  box-shadow: 0 0 0 3px rgba(43, 85, 230, 0.1);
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
  font-size: 13.5px;
  line-height: 1.4;
}

.search-input::placeholder {
  color: var(--sb-faint);
}

.search-clear {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #eef1f8;
  color: var(--sb-muted);
  cursor: pointer;
}

.search-clear:hover {
  color: var(--sb-ink);
  background: #e4e9f5;
}

.sort-switch {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
  padding: 4px;
  border-radius: 13px;
  background: #eef1f8;
}

.sort-option {
  height: 36px;
  padding: 0 13px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--sb-muted);
  font-size: 13px;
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
  background: var(--sb-surface);
  box-shadow: 0 1px 2px rgba(11, 22, 52, 0.1), 0 4px 10px -6px rgba(11, 22, 52, 0.35);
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
    height: 42px;
    border-radius: 12px;
  }

  .search-input {
    font-size: 16px;
  }

  .sort-switch {
    width: 100%;
  }

  .sort-option {
    flex: 1;
    height: 34px;
    padding: 0 8px;
    font-size: 12.5px;
  }
}
</style>
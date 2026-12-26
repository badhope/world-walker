<template>
  <div class="side-stack">
    <section class="side-card notice-card">
      <header class="side-head">
        <h3>更新公告</h3>
        <span class="notice-badge">v{{ version }}</span>
      </header>
      <ul class="notice-list">
        <li
          v-for="(notice, index) in visibleNotices"
          :key="notice.date + notice.text"
          :style="{ '--notice-i': index }"
        >
          <span class="notice-dot"></span>
          <div>
            <p>{{ notice.text }}</p>
            <time>{{ notice.date }}</time>
          </div>
        </li>
      </ul>
      <button
        v-if="notices.length > showLimit"
        class="notice-toggle"
        type="button"
        :aria-expanded="String(expanded)"
        @click="expanded = !expanded"
      >
        {{ expanded ? '收起公告' : `展开全部 ${notices.length} 条` }}
        <AppIcon name="chevron-down" :size="13" :class="{ 'is-open': expanded }" />
      </button>
    </section>

    <section class="side-card repo-card">
      <div class="repo-card-icon">
        <AppIcon name="github" :size="18" />
      </div>
      <div class="repo-card-text">
        <h3>本站已开源</h3>
        <p>Based on EachStar · GPL-3.0</p>
      </div>
      <a
        v-if="repoUrl"
        class="repo-card-link"
        :href="repoUrl"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="打开 StarBridge 开源仓库"
      >
        <AppIcon name="arrow-up-right" :size="16" />
      </a>
    </section>
  </div>
</template>

<script>
import { siteConfig } from '@/config.js'

export default {
  data() {
    return {
      repoUrl: siteConfig.repoUrl,
      version: siteConfig.version,
      expanded: false,
      showLimit: 4,
      notices: [
        {
          date: '2026.12.26',
          text: '广场里的同作者多仓库现在默认只展示第一个，其余收进「展开其余 N 个仓库」；搜索时自动全部展开，我的仓库不折叠',
        },
        {
          date: '2026.12.26',
          text: 'v1.0.0 正式版：公开项目页、分享预览、README 徽章与客户端图标全部换新，Android / Windows 客户端更新到 1.0.0',
        },
        {
          date: '2026.12.26',
          text: '界面换成「子夜星图」：深靛夜空、暖纸星笺与琥珀星光，桌面端新增星图轨道主视觉，手机端同步星点页头与全套光晕动效',
        },
        {
          date: '2026.12.26',
          text: '别人帮你点 Star 后，开着的页面 20 秒内会弹出「回赞提醒」，离线回来后也会补提醒；点一下就能去回 Star',
        },
        {
          date: '2026.12.26',
          text: '新增使用公约与免责声明；每天 Star 默认上限 15 个、每分钟 5 次、间隔 3 秒，慢一点更安全，也倡议点完赞顺手去提个小 PR',
        },
        {
          date: '2026.12.25',
          text: '星桥有了安卓、Windows 客户端与 PWA：页脚「下载 App」可到 Releases 下载安装包，手机也能「添加到主屏幕」当本地应用用；账号、项目与回赞记录仍和网页版同步',
        },
        {
          date: '2026.12.25',
          text: '新增项目公开页 /p/作者/仓库、robots.txt 与动态 sitemap，搜索引擎也能找到广场里的项目；分享弹窗可一键复制 README 徽章，把星桥挂回自己的仓库',
        },
        {
          date: '2026.12.25',
          text: '界面整体焕新为「子夜星图」；分享链接可带项目名和简介预览，GitHub 头像改走本站代理，自己的项目详情里可直接编辑或删除',
        },
        {
          date: '2026.12.25',
          text: '点项目标题可打开站内项目详情：完整介绍、主题与项目主页、最近帮点 / Fork 的伙伴，以及同作者其他项目都在一处',
        },
        {
          date: '2026.12.25',
          text: '「我的仓库」新增互助总览与互助记录：收到帮点、收到 Fork、我帮过的项目一目了然；手机端首屏优先展示项目',
        },
        {
          date: '2026.12.25',
          text: '项目广场支持搜索与排序：找项目、找作者、找语言，按最近活跃 / 帮点最多 / Fork 最多切换',
        },
        {
          date: '2026.12.25',
          text: '新增帮助与新手引导：顶部「帮助」、首次访问引导条和常见问题，第一次来也能看懂怎么互相点亮',
        },
        {
          date: '2026.12.25',
          text: '项目卡片展示仓库官方简介、主语言与平台 Star / Fork，支持一键 Fork 和分享给朋友',
        },
        {
          date: '2026.12.24',
          text: '改为纯互 Star 互助：发布仓库免费，谁帮了你就会收到提醒，一键回 Star 即可',
        },
      ],
    }
  },
  computed: {
    visibleNotices() {
      return this.expanded ? this.notices : this.notices.slice(0, this.showLimit)
    },
  },
}
</script>

<style scoped>
.side-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.notice-card {
  padding: 20px 20px 18px;
}

.side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 15px;
}

.side-head h3 {
  margin: 0;
  color: var(--sb-ink);
  font-family: var(--sb-font-serif-cn);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.015em;
}

.notice-badge {
  display: inline-flex;
  align-items: center;
  height: 23px;
  padding: 0 8px;
  border: 1px solid #d8d0c2;
  border-radius: 999px;
  background: var(--sb-primary-soft);
  color: var(--sb-primary-ink);
  font-family: var(--sb-mono);
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1;
}

.notice-list {
  display: flex;
  flex-direction: column;
  gap: 13px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.notice-list li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.notice-dot {
  width: 6px;
  height: 6px;
  margin-top: 6px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #d8c9ae;
}

.notice-list li:first-child .notice-dot {
  background: var(--sb-star);
  box-shadow: 0 0 0 3px rgba(185, 121, 30, 0.16);
}

.notice-list p {
  margin: 0;
  color: var(--sb-text);
  font-size: 13px;
  line-height: 1.6;
}

.notice-list time {
  display: block;
  margin-top: 3px;
  color: var(--sb-faint);
  font-family: var(--sb-mono);
  font-size: 11.5px;
  letter-spacing: 0.02em;
}

.repo-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px 16px;
}

.repo-card-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 11px;
  background: linear-gradient(160deg, #213858 0%, var(--sb-navy) 100%);
  color: #ffffff;
  box-shadow: 0 8px 16px -10px rgba(16, 27, 49, 0.55);
}

.repo-card-text {
  min-width: 0;
}

.repo-card-text h3 {
  margin: 0;
  color: var(--sb-ink);
  font-size: 14px;
  font-weight: 700;
}

.repo-card-text p {
  margin: 2px 0 0;
  color: var(--sb-muted);
  font-size: 12.5px;
  line-height: 1.45;
}

.repo-card-link {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  margin-left: auto;
  flex-shrink: 0;
  border: 1px solid var(--sb-line);
  border-radius: 9px;
  color: var(--sb-muted);
  transition: color 0.18s ease, border-color 0.18s ease, background 0.18s ease;
}

.repo-card-link:hover {
  border-color: var(--sb-line-strong);
  background: #f2ede3;
  color: var(--sb-ink);
}

/* ===== 子夜星图主题：可收起的星夜公告 ===== */
.notice-card {
  padding: 18px 19px 15px;
  background:
    radial-gradient(240px 120px at 96% 0%, rgba(243, 181, 74, 0.12), transparent 74%),
    linear-gradient(180deg, var(--sb-surface-strong) 0%, var(--sb-surface) 100%);
  border-color: rgba(255, 247, 230, 0.68);
}

.side-head {
  margin-bottom: 12px;
}

.side-head h3 {
  font-size: 16px;
}

.notice-badge {
  border-color: #e8d3ae;
  background: linear-gradient(135deg, #f9e8c4 0%, #f3d49c 100%);
  color: var(--sb-star-ink);
}

.notice-list {
  gap: 12px;
}

.notice-list li {
  animation: sb-notice-in 0.28s ease both;
  animation-delay: calc(var(--notice-i, 0) * 35ms);
}

.notice-list li:first-child .notice-dot {
  background: var(--sb-star);
  box-shadow: 0 0 0 3px rgba(217, 143, 30, 0.18), 0 0 10px rgba(243, 181, 74, 0.38);
}

.notice-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  height: 34px;
  margin-top: 13px;
  padding: 0 10px;
  border: 1px solid var(--sb-line);
  border-radius: 10px;
  background: rgba(255, 252, 245, 0.7);
  color: var(--sb-primary);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease;
}

.notice-toggle:hover {
  border-color: var(--sb-brass-line);
  background: #fffaf0;
  color: var(--sb-primary-ink);
}

.notice-toggle .app-icon {
  transition: transform 0.18s ease;
}

.notice-toggle .app-icon.is-open {
  transform: rotate(180deg);
}

@keyframes sb-notice-in {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (prefers-reduced-motion: reduce) {
  .notice-list li {
    animation: none;
  }
  .notice-toggle .app-icon {
    transition: none;
  }
}
</style>
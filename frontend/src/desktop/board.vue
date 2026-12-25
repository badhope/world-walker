<template>
  <div class="side-stack">
    <section class="side-card notice-card">
      <header class="side-head">
        <h3>更新公告</h3>
        <span class="notice-badge">v{{ version }}</span>
      </header>
      <ul class="notice-list">
        <li>
          <span class="notice-dot"></span>
          <div>
            <p>星桥有了安卓、Windows 客户端与 PWA：页脚「下载 App」可到 Releases 下载安装包，手机也能「添加到主屏幕」当本地应用用；账号、项目与回赞记录仍和网页版同步</p>
            <time>2026.12.25</time>
          </div>
        </li>
        <li>
          <span class="notice-dot"></span>
          <div>
            <p>新增项目公开页 /p/作者/仓库、robots.txt 与动态 sitemap，搜索引擎也能找到广场里的项目；分享弹窗可一键复制 README 徽章，把星桥挂回自己的仓库</p>
            <time>2026.12.25</time>
          </div>
        </li>
        <li>
          <span class="notice-dot"></span>
          <div>
            <p>换了新版「星图手记」界面；分享链接可带项目名和简介预览，GitHub 头像改走本站代理，自己的项目详情里可直接编辑或删除</p>
            <time>2026.12.25</time>
          </div>
        </li>
        <li>
          <span class="notice-dot"></span>
          <div>
            <p>点项目标题可打开站内项目详情：完整介绍、主题与项目主页、最近帮点 / Fork 的伙伴，以及同作者其他项目都在一处</p>
            <time>2026.12.25</time>
          </div>
        </li>
        <li>
          <span class="notice-dot"></span>
          <div>
            <p>「我的仓库」新增互助总览与互助记录：收到帮点、收到 Fork、我帮过的项目一目了然；手机端首屏优先展示项目</p>
            <time>2026.12.25</time>
          </div>
        </li>
        <li>
          <span class="notice-dot"></span>
          <div>
            <p>项目广场支持搜索与排序：找项目、找作者、找语言，按最近活跃 / 帮点最多 / Fork 最多切换</p>
            <time>2026.12.25</time>
          </div>
        </li>
        <li>
          <span class="notice-dot"></span>
          <div>
            <p>新增帮助与新手引导：顶部「帮助」、首次访问引导条和常见问题，第一次来也能看懂怎么互相点亮</p>
            <time>2026.12.25</time>
          </div>
        </li>
        <li>
          <span class="notice-dot"></span>
          <div>
            <p>项目卡片展示仓库官方简介、主语言与平台 Star / Fork，支持一键 Fork 和分享给朋友</p>
            <time>2026.12.25</time>
          </div>
        </li>
        <li>
          <span class="notice-dot"></span>
          <div>
            <p>改为纯互 Star 互助：发布仓库免费，谁帮了你就会收到提醒，一键回 Star 即可</p>
            <time>2026.12.24</time>
          </div>
        </li>
      </ul>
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
    }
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
</style>
<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { articlesApi, tagsApi } from '../api'
import type { Article, Tag } from '../types'
import { sanitizeHtml } from '../utils/sanitize'

const router = useRouter()
const articles = ref<Article[]>([])
const tags = ref<Tag[]>([])
const total = ref(0)
const loading = ref(true)
const page = ref(1)
const activeTag = ref('')
const pageSize = 10

const isFirstLoad = ref(true)

onMounted(async () => {
  isFirstLoad.value = true
  await Promise.all([fetchArticles(), fetchTags()])
  isFirstLoad.value = false
})

async function fetchArticles() {
  loading.value = true
  try {
    const params: any = { page: page.value, limit: pageSize }
    const result = await articlesApi.list(params)
    articles.value = result.items
    total.value = result.total
  } finally {
    loading.value = false
  }
}

async function fetchTags() {
  try {
    tags.value = await tagsApi.list()
  } catch (_) { /* ignore */ }
}

function goArticle(id: number) {
  router.push(`/article/${id}`)
}

function filterByTag(tag: Tag) {
  activeTag.value = activeTag.value === tag.name ? '' : tag.name
}

const totalPages = computed(() => Math.ceil(total.value / pageSize))

const tagCounts = computed(() => {
  const map: Record<string, number> = {}
  articles.value.forEach(a => {
    a.tags?.forEach(t => {
      map[t.name] = (map[t.name] || 0) + 1
    })
  })
  return map
})

function handlePageChange(p: number) {
  page.value = p
  fetchArticles()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function readingTime(content: string): string {
  const words = content.replace(/<[^>]*>/g, '').length
  const min = Math.max(1, Math.ceil(words / 300))
  return `${min} 分钟`
}

function stripHtml(html: string): string {
  return sanitizeHtml(html).replace(/<[^>]*>/g, '').substring(0, 200)
}


</script>

<template>
  <div class="blog-home">
    <!-- Tag Strip -->
    <div class="tag-strip">
      <div class="tag-strip-inner">
        <button
          class="tag-pill"
          :class="{ active: activeTag === '' }"
          @click="activeTag = ''"
        >
          全部
        </button>
        <button
          v-for="tag in tags"
          :key="tag.id"
          class="tag-pill"
          :class="{ active: activeTag === tag.name }"
          @click="filterByTag(tag)"
        >
          {{ tag.name }}
          <span class="tag-count">{{ tagCounts[tag.name] || 0 }}</span>
        </button>
      </div>
    </div>

    <div class="content-layout">
      <div class="article-feed">
        <!-- Loading Skeleton -->
        <div v-if="loading && isFirstLoad" class="skeleton-list">
          <div v-for="n in 4" :key="n" class="skeleton-card">
            <div class="skeleton-line w-40"></div>
            <div class="skeleton-line w-70"></div>
            <div class="skeleton-line w-90"></div>
            <div class="skeleton-line w-50"></div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else-if="articles.length === 0" class="empty-state">
          <svg class="empty-icon" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
            <line x1="8" y1="7" x2="16" y2="7"/>
            <line x1="8" y1="11" x2="14" y2="11"/>
          </svg>
          <h3>还没有文章</h3>
          <p>开始写你的第一篇博客吧 ✨</p>
        </div>

        <!-- Article Cards -->
        <TransitionGroup name="card" tag="div" class="card-list">
          <article
            v-for="article in articles"
            :key="article.id"
            class="article-card"
            @click="goArticle(article.id)"
          >
            <div class="card-tags">
              <span
                v-for="tag in article.tags"
                :key="tag.id"
                class="card-tag"
              >
                {{ tag.name }}
              </span>
            </div>
            <h2 class="card-title">{{ article.title }}</h2>
            <p class="card-excerpt">{{ stripHtml(article.content) }}...</p>
            <div class="card-footer">
              <span class="card-date">{{ new Date(article.createdAt).toLocaleDateString('zh-CN') }}</span>
              <span class="card-sep"></span>
              <span class="card-readtime">{{ readingTime(article.content) }}</span>
              <span class="card-sep"></span>
              <span class="card-views">{{ article.views }} 阅读</span>
            </div>
          </article>
        </TransitionGroup>

        <!-- Pagination -->
        <div v-if="totalPages > 1" class="pagination-wrap">
          <button
            class="page-btn"
            :disabled="page <= 1"
            @click="handlePageChange(page - 1)"
          >
            ← 上一页
          </button>
          <div class="page-nums">
            <button
              v-for="p in totalPages"
              :key="p"
              class="page-num"
              :class="{ active: p === page }"
              @click="handlePageChange(p)"
            >
              {{ p }}
            </button>
          </div>
          <button
            class="page-btn"
            :disabled="page >= totalPages"
            @click="handlePageChange(page + 1)"
          >
            下一页 →
          </button>
        </div>
      </div>

      <aside class="sidebar">
        <div class="sidebar-card profile-card">
          <div class="avatar">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          <h3>CC Blog</h3>
          <p class="bio">记录技术与思考</p>
        </div>

        <div class="sidebar-card">
          <h4 class="sidebar-title">标签云</h4>
          <div class="tag-cloud">
            <button
              v-for="tag in tags"
              :key="tag.id"
              class="cloud-tag"
              :class="{ active: activeTag === tag.name }"
              @click="filterByTag(tag)"
            >
              {{ tag.name }}
            </button>
          </div>
          <div v-if="tags.length === 0" class="sidebar-empty">暂无标签</div>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.blog-home {
  animation: fadeUp 0.5s ease-out;
}

/* ==================== Tag Strip ==================== */
.tag-strip {
  margin-bottom: 32px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}

.tag-strip::-webkit-scrollbar {
  display: none;
}

.tag-strip-inner {
  display: flex;
  gap: 8px;
  padding-bottom: 4px;
}

.tag-pill {
  flex-shrink: 0;
  padding: 7px 18px;
  border-radius: 100px;
  border: 1px solid var(--border-color);
  background: var(--card-bg);
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.25s ease;
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: inherit;
  box-shadow: var(--shadow-sm);
}

.tag-pill:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
  box-shadow: var(--shadow-md);
}

.tag-pill.active {
  background: var(--accent);
  color: #fff;
  border-color: var(--accent);
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.3);
}

.tag-count {
  font-size: 11px;
  opacity: 0.65;
  font-weight: 600;
}

/* ==================== Layout ==================== */
.content-layout {
  display: grid;
  grid-template-columns: 1fr 280px;
  gap: 40px;
  align-items: start;
}

@media (max-width: 900px) {
  .content-layout {
    grid-template-columns: 1fr;
  }
  .sidebar { display: none; }
}

/* ==================== Article Cards ==================== */
.card-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.article-card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: var(--card-radius);
  padding: 24px 28px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.article-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 3px;
  height: 100%;
  background: var(--accent-gradient);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform 0.35s ease;
}

.article-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-lg);
  border-color: var(--accent-border);
}

.article-card:hover::before {
  transform: scaleY(1);
}

.card-tags {
  display: flex;
  gap: 6px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.card-tag {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 100px;
  background: var(--accent-soft);
  color: var(--accent);
  letter-spacing: 0.02em;
  text-transform: lowercase;
}

.card-title {
  font-family: var(--font-heading);
  font-size: 21px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 10px;
  line-height: 1.35;
  letter-spacing: -0.02em;
  transition: color 0.2s ease;
}

.article-card:hover .card-title {
  color: var(--accent);
}

.card-excerpt {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.7;
  margin-bottom: 16px;
}

.card-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-tertiary);
}

.card-sep {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--text-tertiary);
  opacity: 0.4;
}

/* ==================== Skeleton ==================== */
.skeleton-card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: var(--card-radius);
  padding: 24px 28px;
  margin-bottom: 16px;
}

.skeleton-line {
  height: 14px;
  border-radius: 6px;
  background: linear-gradient(90deg, var(--skeleton-start) 25%, var(--skeleton-end) 50%, var(--skeleton-start) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s ease-in-out infinite;
  margin-bottom: 14px;
}

.skeleton-line:last-child {
  margin-bottom: 0;
}

.skeleton-line.w-40 { width: 40%; }
.skeleton-line.w-50 { width: 50%; }
.skeleton-line.w-70 { width: 70%; }
.skeleton-line.w-90 { width: 90%; }

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* ==================== Empty State ==================== */
.empty-state {
  text-align: center;
  padding: 80px 20px;
  color: var(--text-secondary);
}

.empty-icon {
  margin-bottom: 20px;
  opacity: 0.3;
  stroke: var(--text-tertiary);
}

.empty-state h3 {
  font-family: var(--font-heading);
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 8px;
  color: var(--text-primary);
}

.empty-state p {
  font-size: 14px;
  color: var(--text-tertiary);
}

/* ==================== Pagination ==================== */
.pagination-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-top: 40px;
  padding: 24px 0 40px;
}

.page-btn {
  padding: 8px 20px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  background: var(--card-bg);
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
  box-shadow: var(--shadow-sm);
}

.page-btn:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
  box-shadow: var(--shadow-md);
}

.page-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.page-nums {
  display: flex;
  gap: 4px;
}

.page-num {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
}

.page-num:hover {
  background: var(--hover-bg);
}

.page-num.active {
  background: var(--accent);
  color: #fff;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.3);
}

/* ==================== Sidebar ==================== */
.sidebar {
  display: flex;
  flex-direction: column;
  gap: 24px;
  position: sticky;
  top: 100px;
}

.sidebar-card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: var(--card-radius);
  padding: 24px;
  box-shadow: var(--shadow-sm);
}

.profile-card {
  text-align: center;
}

.avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--accent-gradient);
  margin: 0 auto 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
}

.profile-card h3 {
  font-family: var(--font-heading);
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.bio {
  font-size: 13px;
  color: var(--text-tertiary);
}

.sidebar-title {
  font-family: var(--font-heading);
  font-size: 12px;
  font-weight: 600;
  color: var(--text-tertiary);
  margin-bottom: 16px;
  text-transform: uppercase;
  letter-spacing: 1.5px;
}

.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.cloud-tag {
  padding: 4px 12px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
}

.cloud-tag:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
}

.cloud-tag.active {
  background: var(--accent);
  color: #fff;
  border-color: var(--accent);
}

.sidebar-empty {
  font-size: 13px;
  color: var(--text-tertiary);
}

/* ==================== Transitions ==================== */
.card-enter-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.card-leave-active {
  transition: all 0.3s ease;
}

.card-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.card-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

.card-move {
  transition: transform 0.4s ease;
}

@keyframes fadeUp {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>

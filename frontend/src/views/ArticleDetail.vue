<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { articlesApi } from '../api'
import type { Article } from '../types'
import { sanitizeHtml } from '../utils/sanitize'

const route = useRoute()
const router = useRouter()
const article = ref<Article | null>(null)
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  const id = Number(route.params.id)
  if (!id) {
    error.value = '文章不存在'
    loading.value = false
    return
  }
  try {
    article.value = await articlesApi.get(id)
    articlesApi.incrementViews(id).catch(() => {})
  } catch (e: any) {
    error.value = e.message || '加载失败'
  } finally {
    loading.value = false
  }
})

function goBack() {
  router.back()
}

const readingTime = computed(() => {
  if (!article.value) return ''
  const text = article.value.content.replace(/<[^>]*>/g, '')
  const min = Math.max(1, Math.ceil(text.length / 300))
  return `${min} 分钟`
})
</script>

<template>
  <div class="detail-page">
    <!-- Loading State -->
    <div v-if="loading" class="detail-loading">
      <div class="skeleton-bar"></div>
      <div class="loading-skeleton">
        <div class="skeleton-block w-80 h-10"></div>
        <div class="skeleton-block w-50 h-4"></div>
        <div class="skeleton-block w-100 h-3"></div>
        <div class="skeleton-block w-100 h-80"></div>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="detail-error">
      <div class="error-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
      </div>
      <h3>{{ error }}</h3>
      <button class="back-link" @click="goBack">返回首页</button>
    </div>

    <!-- Article Content -->
    <template v-else-if="article">
      <button class="back-btn" @click="goBack">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"/>
          <polyline points="12 19 5 12 12 5"/>
        </svg>
        返回
      </button>

      <article class="article-detail">
        <header class="article-header">
          <div class="header-meta">
            <span class="meta-date">{{ new Date(article.createdAt).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }) }}</span>
            <span class="meta-sep"></span>
            <span class="meta-reading">{{ readingTime }}</span>
            <span class="meta-sep"></span>
            <span class="meta-views">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              {{ article.views }}
            </span>
          </div>

          <h1 class="article-title">{{ article.title }}</h1>

          <div class="header-tags">
            <span v-for="tag in article.tags" :key="tag.id" class="article-tag">{{ tag.name }}</span>
          </div>
        </header>

        <div class="article-body" v-html="sanitizeHtml(article.content)"></div>

        <footer class="article-footer">
          <div class="footer-actions">
            <button class="back-btn footer-back" @click="goBack">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"/>
                <polyline points="12 19 5 12 12 5"/>
              </svg>
              返回文章列表
            </button>
            <span v-if="article.isDraft" class="draft-badge">草稿</span>
          </div>
          <p class="footer-updated">最后更新于 {{ new Date(article.updatedAt).toLocaleDateString('zh-CN') }}</p>
        </footer>
      </article>
    </template>
  </div>
</template>

<style scoped>
.detail-page {
  animation: fadeUp 0.5s ease-out;
  max-width: 860px;
  margin: 0 auto;
}

/* ==================== Back Button ==================== */
.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 16px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--card-bg);
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-bottom: 24px;
  font-family: inherit;
  box-shadow: var(--shadow-sm);
}

.back-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
  box-shadow: var(--shadow-md);
}

/* ==================== Loading ==================== */
.detail-loading {
  padding: 40px 0;
}

.skeleton-bar {
  height: 200px;
  border-radius: var(--card-radius);
  background: linear-gradient(135deg, var(--skeleton-start), var(--skeleton-end));
  margin-bottom: 32px;
}

.loading-skeleton {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.skeleton-block {
  border-radius: 8px;
  background: linear-gradient(90deg, var(--skeleton-start) 25%, var(--skeleton-end) 50%, var(--skeleton-start) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s ease-in-out infinite;
}

.skeleton-block.w-80 { width: 80%; }
.skeleton-block.w-50 { width: 50%; }
.skeleton-block.w-100 { width: 100%; }
.skeleton-block.h-10 { height: 40px; }
.skeleton-block.h-4 { height: 16px; }
.skeleton-block.h-3 { height: 12px; }
.skeleton-block.h-80 { height: 320px; }

/* ==================== Error ==================== */
.detail-error {
  text-align: center;
  padding: 80px 20px;
}

.error-icon {
  opacity: 0.3;
  margin-bottom: 16px;
  color: var(--text-tertiary);
}

.detail-error h3 {
  font-family: var(--font-heading);
  color: var(--text-primary);
  margin-bottom: 20px;
  font-size: 18px;
}

.back-link {
  padding: 8px 24px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  background: var(--card-bg);
  color: var(--accent);
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  font-family: inherit;
  transition: all 0.2s ease;
  box-shadow: var(--shadow-sm);
}

.back-link:hover {
  background: var(--accent-soft);
  border-color: var(--accent);
}

/* ==================== Article Detail ==================== */
.article-detail {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: var(--shadow-md);
}

/* Header */
.article-header {
  padding: 48px 56px 32px;
  border-bottom: 1px solid var(--border-color);
}

@media (max-width: 768px) {
  .article-header {
    padding: 32px 24px 24px;
  }
}

.header-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-tertiary);
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.meta-views {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.meta-sep {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--text-tertiary);
  opacity: 0.4;
}

.article-title {
  font-family: var(--font-heading);
  font-size: 36px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--text-primary);
  letter-spacing: -0.03em;
  margin-bottom: 20px;
}

@media (max-width: 768px) {
  .article-title {
    font-size: 26px;
  }
}

.header-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.article-tag {
  padding: 4px 12px;
  border-radius: 100px;
  font-size: 11px;
  font-weight: 600;
  background: var(--accent-soft);
  color: var(--accent);
  letter-spacing: 0.02em;
}

/* Body */
.article-body {
  padding: 48px 56px;
  font-size: 16px;
  line-height: 1.85;
  color: var(--text-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.article-body :deep(*:not(pre) *):not(code) {
  max-width: 720px;
  width: 100%;
}

.article-body :deep(pre) {
  max-width: 820px;
  width: 100%;
}

.article-body :deep(img) {
  max-width: 820px;
}

@media (max-width: 768px) {
  .article-body {
    padding: 24px;
  }
}

/* Footer */
.article-footer {
  padding: 24px 56px 32px;
}

.footer-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.footer-back {
  margin-bottom: 0;
}

.draft-badge {
  padding: 3px 10px;
  border-radius: 100px;
  background: rgba(245, 158, 11, 0.15);
  color: #f59e0b;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.footer-updated {
  font-size: 12px;
  color: var(--text-tertiary);
}

/* ==================== Animations ==================== */
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>

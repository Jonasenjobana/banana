import { defineStore } from 'pinia'
import { ref } from 'vue'
import { articlesApi } from '../api'
import type { Article } from '../types'

export const useArticlesStore = defineStore('articles', () => {
  const articles = ref<Article[]>([])
  const total = ref(0)
  const loading = ref(false)

  async function fetchArticles(params?: { page?: number; limit?: number; draft?: boolean }) {
    loading.value = true
    try {
      const result = await articlesApi.list(params)
      articles.value = result.items
      total.value = result.total
    } finally {
      loading.value = false
    }
  }

  return { articles, total, loading, fetchArticles }
})

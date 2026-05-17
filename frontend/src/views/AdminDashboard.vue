<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { articlesApi } from '../api'
import type { Article } from '../types'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const auth = useAuthStore()
const articles = ref<Article[]>([])
const loading = ref(true)

onMounted(async () => {
  await fetchArticles()
})

async function fetchArticles() {
  loading.value = true
  try {
    const result = await articlesApi.list({ limit: 100 })
    articles.value = result.items
  } finally {
    loading.value = false
  }
}

function editArticle(id: number) {
  router.push(`/admin/editor/${id}`)
}

async function deleteArticle(id: number, title: string) {
  try {
    await ElMessageBox.confirm(`确认删除「${title}」？`, '删除确认', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await articlesApi.delete(id)
    ElMessage.success('已删除')
    articles.value = articles.value.filter(a => a.id !== id)
  } catch {
    // cancelled
  }
}

function handleLogout() {
  auth.logout()
  router.push('/')
}
</script>

<template>
  <div class="admin-page">
    <div class="admin-header">
      <div class="admin-header-left">
        <h1>文章管理</h1>
        <span class="admin-count">共 {{ articles.length }} 篇</span>
      </div>
      <div class="admin-header-right">
        <div class="admin-user">
          <img v-if="auth.user?.avatar" :src="auth.user.avatar" class="admin-avatar" />
          <span class="admin-username">{{ auth.user?.username }}</span>
        </div>
        <el-button type="primary" @click="router.push('/admin/editor')">写新文章</el-button>
        <el-button @click="router.push('/')">返回前台</el-button>
        <el-button @click="handleLogout">退出</el-button>
      </div>
    </div>

    <div class="admin-table-wrap">
      <el-table v-loading="loading" :data="articles" style="width: 100%" stripe>
        <el-table-column prop="title" label="标题" min-width="300">
          <template #default="{ row }">
            <div class="table-title">
              <span>{{ row.title }}</span>
              <el-tag v-if="row.isDraft" size="small" type="warning" class="draft-tag">草稿</el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="标签" width="200">
          <template #default="{ row }">
            <el-tag v-for="tag in row.tags" :key="tag.id" size="small" style="margin-right: 4px">
              {{ tag.name }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="views" label="阅读" width="80" align="center" />
        <el-table-column label="更新时间" width="180">
          <template #default="{ row }">
            {{ new Date(row.updatedAt).toLocaleDateString('zh-CN') }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="editArticle(row.id)">编辑</el-button>
            <el-button size="small" type="danger" @click="deleteArticle(row.id, row.title)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="!loading && articles.length === 0" class="admin-empty">
        <p>还没有文章，开始写第一篇吧</p>
        <el-button type="primary" @click="router.push('/admin/editor')">写新文章</el-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.admin-page {
  animation: fadeUp 0.4s ease-out;
}

.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 12px;
}

.admin-header-left {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.admin-header-left h1 {
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary);
}

.admin-count {
  font-size: 14px;
  color: var(--text-tertiary);
}

.admin-header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.admin-user {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-right: 8px;
}

.admin-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
}

.admin-username {
  font-size: 14px;
  color: var(--text-primary);
  font-weight: 500;
}

.admin-table-wrap {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 16px;
  overflow: hidden;
}

.table-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.draft-tag {
  flex-shrink: 0;
}

.admin-empty {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-secondary);
}

.admin-empty p {
  margin-bottom: 16px;
}

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>

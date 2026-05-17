<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { ElLoading } from 'element-plus'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

onMounted(async () => {
  const token = route.query.token as string
  if (!token) {
    router.push('/login')
    return
  }

  const loading = ElLoading.service({ fullscreen: true, text: '登录中...' })

  try {
    await auth.setToken(token)
    const redirect = route.query.redirect as string || '/admin'
    router.push(redirect)
  } catch {
    router.push('/login')
  } finally {
    loading.close()
  }
})
</script>

<template>
  <div class="callback-page">
    <div class="callback-loading">
      <div class="spinner"></div>
      <p>正在登录...</p>
    </div>
  </div>
</template>

<style scoped>
.callback-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 120px);
}

.callback-loading {
  text-align: center;
  color: var(--text-secondary);
}

.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--border-color);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>

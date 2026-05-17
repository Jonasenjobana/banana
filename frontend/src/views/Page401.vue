<script setup lang="ts">
import { authApi } from '../api'

function switchAccount() {
  window.location.href = authApi.loginUrl('select_account')
}
</script>

<template>
  <div class="_401-page">
    <div class="_401-card">
      <div class="_401-code">401</div>
      <h1>无权访问</h1>
      <p class="_401-desc">你没有权限访问该资源，请使用授权的 GitHub 账号登录。</p>
      <div class="_401-actions">
        <router-link to="/" class="btn-home">返回首页</router-link>
        <router-link to="/login" class="btn-login">重新登录</router-link>
        <button class="btn-switch" @click="switchAccount">切换 GitHub 账号</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
._401-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 120px);
  animation: fadeUp 0.5s ease-out;
}

._401-card {
  text-align: center;
  max-width: 420px;
  width: 100%;
}

._401-code {
  font-family: var(--font-heading);
  font-size: 96px;
  font-weight: 800;
  line-height: 1;
  color: var(--accent);
  opacity: 0.3;
  margin-bottom: 8px;
  letter-spacing: -0.04em;
}

._401-card h1 {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 12px;
}

._401-desc {
  font-size: 15px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin-bottom: 32px;
}

._401-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}

.btn-home,
.btn-login,
.btn-switch {
  display: inline-flex;
  align-items: center;
  padding: 10px 24px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.2s;
  font-family: inherit;
}

.btn-home {
  background: var(--accent);
  color: #fff;
  border: none;
}

.btn-home:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

.btn-login {
  background: transparent;
  color: var(--text-primary);
  border: 1px solid var(--border-color);
}

.btn-login:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.btn-switch {
  background: transparent;
  color: var(--text-secondary);
  border: 1px solid var(--border-color);
  cursor: pointer;
}

.btn-switch:hover {
  border-color: var(--accent);
  color: var(--accent);
}

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>

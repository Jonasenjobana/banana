import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '../api'

export interface AuthUser {
  id: string
  username: string
  avatar: string
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const ready = ref(false)

  const isAuthenticated = computed(() => !!user.value)

  async function setToken(newToken: string) {
    await authApi.createSession(newToken)
    await fetchProfile()
  }

  async function fetchProfile() {
    try {
      user.value = await authApi.getProfile()
    } catch {
      user.value = null
    }
  }

  async function logout() {
    try {
      await authApi.logout()
    } catch {
      // ignore network errors
    }
    user.value = null
  }

  async function init() {
    await fetchProfile()
    ready.value = true
  }

  return { user, ready, isAuthenticated, setToken, fetchProfile, logout, init }
})

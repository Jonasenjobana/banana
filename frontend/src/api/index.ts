import type { ApiResponse, Article, PaginatedResult, Tag } from '../types'

const BASE_URL = '/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const json: ApiResponse<T> = await res.json()
  if (json.code !== 200) {
    throw new Error(json.message)
  }
  return json.data
}

export const articlesApi = {
  list(params?: { page?: number; limit?: number; draft?: boolean }) {
    const query = new URLSearchParams()
    if (params?.page) query.set('page', String(params.page))
    if (params?.limit) query.set('limit', String(params.limit))
    if (params?.draft !== undefined) query.set('draft', String(params.draft))
    return request<PaginatedResult<Article>>(`/articles?${query}`)
  },
  get(id: number) {
    return request<Article>(`/articles/${id}`)
  },
  create(data: { title: string; content: string; isDraft?: boolean; tags?: string[] }) {
    return request<Article>('/articles', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  update(id: number, data: Partial<{ title: string; content: string; isDraft: boolean; tags: string[] }>) {
    return request<Article>(`/articles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },
  delete(id: number) {
    return request<void>(`/articles/${id}`, { method: 'DELETE' })
  },
  incrementViews(id: number) {
    return request<Article>(`/articles/${id}/views`, { method: 'POST' })
  },
}

export const tagsApi = {
  list() {
    return request<Tag[]>('/tags')
  },
}

export const uploadApi = {
  async image(file: File): Promise<{ url: string }> {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch(`${BASE_URL}/upload/image`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    })
    const json: ApiResponse<{ url: string }> = await res.json()
    if (json.code !== 200) {
      throw new Error(json.message)
    }
    return json.data
  },
}

export const authApi = {
  loginUrl(prompt?: string) {
    if (prompt) {
      return `${BASE_URL}/auth/github?prompt=${prompt}`
    }
    return `${BASE_URL}/auth/github`
  },
  getProfile() {
    return request<{ id: string; username: string; avatar: string }>('/auth/profile')
  },
  createSession(token: string) {
    return request<{ ok: boolean }>('/auth/session', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
  },
  logout() {
    return request<{ ok: boolean }>('/auth/logout', {
      method: 'POST',
    })
  },
}

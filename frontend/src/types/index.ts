export interface Article {
  id: number
  title: string
  content: string
  isDraft: boolean
  views: number
  tags: Tag[]
  createdAt: string
  updatedAt: string
}

export interface Tag {
  id: number
  name: string
}

export interface ApiResponse<T> {
  data: T
  code: number
  message: string
}

export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

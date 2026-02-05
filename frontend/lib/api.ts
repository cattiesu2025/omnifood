const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
}

export async function api<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body } = options

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || 'Request failed')
  }

  return data
}

// Auth API
export const authApi = {
  register: (data: { email: string; password: string; name: string }) =>
    api<{ user: User }>('/auth/register', { method: 'POST', body: data }),

  login: (data: { email: string; password: string }) =>
    api<{ user: User }>('/auth/login', { method: 'POST', body: data }),

  logout: () => api<{ message: string }>('/auth/logout', { method: 'POST' }),

  me: () => api<{ user: User }>('/auth/me'),
}

export interface User {
  id: string
  email: string
  name: string
  role: 'CUSTOMER' | 'ADMIN'
  phone?: string
}

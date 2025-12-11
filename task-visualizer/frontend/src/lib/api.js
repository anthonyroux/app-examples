// API client for backend
const API_BASE = '/api'

export const api = {
  // Contracts
  async getContracts() {
    const res = await fetch(`${API_BASE}/contracts`)
    if (!res.ok) {
      const error = await res.text()
      throw new Error(error || 'Failed to fetch contracts')
    }
    return res.json()
  },

  // Tasks
  async listTasks(params = {}) {
    const queryString = new URLSearchParams(params).toString()
    const url = `${API_BASE}/tasks${queryString ? `?${queryString}` : ''}`
    const res = await fetch(url)
    if (!res.ok) {
      const error = await res.text()
      throw new Error(error || 'Failed to fetch tasks')
    }
    return res.json()
  },

  async getTask(taskId) {
    const res = await fetch(`${API_BASE}/tasks/${taskId}`)
    if (!res.ok) {
      const error = await res.text()
      throw new Error(error || 'Failed to fetch task')
    }
    return res.json()
  },

  async getTaskProducts(taskId) {
    const res = await fetch(`${API_BASE}/tasks/${taskId}/products`)
    if (!res.ok) {
      const error = await res.text()
      throw new Error(error || 'Failed to fetch products')
    }
    return res.json()
  },

  async getTaskScene(taskId) {
    const res = await fetch(`${API_BASE}/tasks/${taskId}/scene`)
    if (!res.ok) {
      // Handle 404 gracefully (scene not available for this task/status)
      if (res.status === 404) {
        const errorData = await res.json().catch(() => ({ detail: 'Scene not found' }))
        const error = new Error(errorData.detail || 'Scene not found')
        error.status = 404
        throw error
      }
      const error = await res.text()
      throw new Error(error || 'Failed to fetch scene')
    }
    return res.json()
  }
}

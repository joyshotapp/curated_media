import axios from 'axios'

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    console.error('[API Error]', err?.response?.data || err.message)
    return Promise.reject(err)
  }
)

export const articles = {
  list:      (params = {}) => api.get('/articles', { params }),
  listAll:   (params = {}) => api.get('/articles', { params: { ...params, admin: 'true' } }),
  get:       (id)          => api.get(`/articles/${id}`),
  update:    (id, data)    => api.patch(`/articles/${id}`, data),
  delete:    (id)          => api.delete(`/articles/${id}`),
  writeDraft: (id)         => api.post(`/articles/${id}/write-draft`, {}, { timeout: 120000 }),
  writeDrafts:(data = {})  => api.post('/articles/write-drafts', data, { timeout: 120000 }),
  factCheck: (id)          => api.post(`/articles/${id}/fact-check`, {}, { timeout: 120000 }),
  editorialReview: (id)    => api.post(`/articles/${id}/editorial-review`, {}, { timeout: 120000 }),
  approve:   (id, data={}) => api.post(`/articles/${id}/approve`, data),
  reject:    (id, data={}) => api.post(`/articles/${id}/reject`, data),
  publish:   (id)          => api.post(`/articles/${id}/publish`),
}

export const newsletters = {
  list:     (params = {}) => api.get('/newsletters', { params }),
  get:      (id)          => api.get(`/newsletters/${id}`),
  generate: ()            => api.post('/newsletters/generate-and-review', {}, { timeout: 120000 }),
  update:   (id, data)    => api.patch(`/newsletters/${id}`, data),
  review:   (id, data)    => api.post(`/newsletters/${id}/review`, data),
  send:     (id)          => api.post(`/newsletters/${id}/send`),
}

export const admin = {
  dashboard:       ()       => api.get('/dashboard'),
  kpi:             ()       => api.get('/kpi'),
  readers:         ()       => api.get('/admin/readers'),
  getSources:      ()       => api.get('/admin/sources'),
  addSource:       (data)   => api.post('/admin/sources', data),
  updateSource:    (data)   => api.patch('/admin/sources', data),
  deleteSource:    (data)   => api.delete('/admin/sources', { data }),
  getSettings:     ()       => api.get('/admin/settings'),
  updateSettings:  (data)   => api.patch('/admin/settings', data),
  pipeline:        ()       => api.get('/pipeline/ingest-jobs'),
  triggerIngest:   (data)   => api.post('/pipeline/ingest', data, { timeout: 120000 }),
  behaviors:       ()       => api.get('/behaviors'),
  proposals:       ()       => api.get('/proposals'),
  approveProposal: (id)     => api.post(`/proposals/${id}/approve`),
  getAgenda:       ()       => api.get('/admin/agenda'),
  refreshAgenda:   ()       => api.post('/admin/agenda/refresh'),
  updateAgenda:    (data)   => api.patch('/admin/agenda', data),
  getCosts:        ()       => api.get('/admin/costs'),
  getCostLog:      (limit)  => api.get('/admin/costs/log', { params: { limit } }),
}

// Generate a RFC 4122 UUID v4
function generateUUID() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16)
  })
}

// Persistent user ID stored in localStorage (auto-generated proper UUID on first visit)
function getOrCreateUserId() {
  if (typeof window === 'undefined') return '00000000-0000-0000-0000-000000000000'
  let id = localStorage.getItem('cm_user_id')
  if (!id || !id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
    id = generateUUID()
    localStorage.setItem('cm_user_id', id)
  }
  return id
}
const DEFAULT_USER_ID = getOrCreateUserId()

export const profile = {
  get:    ()     => api.get(`/profile/${DEFAULT_USER_ID}`),
  update: (data) => api.post(`/profile/${DEFAULT_USER_ID}`, data),
}

export default api

import api from './api'

export const publicApi = {
  bootstrap: () => api.get('/bootstrap').then((r) => r.data),
  settings: () => api.get('/settings').then((r) => r.data),
  services: () => api.get('/services').then((r) => r.data),
  service: (slug) => api.get(`/services/${encodeURIComponent(slug)}`).then((r) => r.data),
  pricing: (params) => api.get('/pricing', { params }).then((r) => r.data),
  categories: () => api.get('/categories').then((r) => r.data),
  portfolio: (params) => api.get('/portfolio', { params }).then((r) => r.data),
  testimonials: (params) => api.get('/testimonials', { params }).then((r) => r.data),
  /** formData: FormData with fields from CONTRACT (files under key "files") */
  submitEnquiry: (formData, onUploadProgress) =>
    api.post('/enquiries', formData, { onUploadProgress, timeout: 120000 }).then((r) => r.data),
}

export default publicApi

export const trackApi = {
  find: (tracking_code, email) => api.post('/enquiries/track', { tracking_code, email }).then((r) => r.data),
  update: (body) => api.put('/enquiries/track', body).then((r) => r.data),
}

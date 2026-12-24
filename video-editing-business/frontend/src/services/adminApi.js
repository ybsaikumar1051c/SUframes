import api from './api'

const d = (p) => p.then((r) => r.data)
const crud = (base) => ({
  list: (params) => d(api.get(`/admin/${base}`, { params })),
  get: (id) => d(api.get(`/admin/${base}/${id}`)),
  create: (body) => d(api.post(`/admin/${base}`, body)),
  update: (id, body) => d(api.put(`/admin/${base}/${id}`, body)),
  remove: (id) => d(api.delete(`/admin/${base}/${id}`)),
})

export const adminApi = {
  // auth
  login: (email, password) => d(api.post('/admin/login', { email, password })),
  logout: () => d(api.post('/admin/logout')),
  forgotPassword: (email) => d(api.post('/admin/forgot-password', { email })),
  resetPassword: (token, password) => d(api.post('/admin/reset-password', { token, password })),
  profile: () => d(api.get('/admin/profile')),
  updateProfile: (body) => d(api.put('/admin/profile', body)),
  changePassword: (current_password, new_password) =>
    d(api.put('/admin/profile/password', { current_password, new_password })),

  dashboard: () => d(api.get('/admin/dashboard')),

  // settings & social
  getSettings: () => d(api.get('/admin/settings')),
  updateSettings: (partial) => d(api.put('/admin/settings', partial)),
  getSocialLinks: () => d(api.get('/admin/social-links')),
  saveSocialLinks: (links) => d(api.put('/admin/social-links', links)),

  services: crud('services'),
  pricing: { ...crud('pricing'), setCurrency: (currency, currency_symbol) => d(api.put('/admin/pricing/currency', { currency, currency_symbol })) },
  categories: crud('categories'),
  portfolio: {
    ...crud('portfolio'),
    reorder: (ids) => d(api.put('/admin/portfolio/reorder', { ids })),
    thumbnailFromLink: (url) => d(api.post('/admin/portfolio/thumbnail-from-link', { url })),
  },
  enquiries: { ...crud('enquiries'), convert: (id) => d(api.post(`/admin/enquiries/${id}/convert`)) },
  orders: crud('orders'),
  testimonials: crud('testimonials'),

  uploadSignature: (resource_type, folder) => d(api.post('/admin/uploads/signature', { resource_type, folder })),
  uploadViaServer: (file, kind, onUploadProgress) => {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('kind', kind)
    return d(api.post('/admin/uploads', fd, { onUploadProgress, timeout: 600000 }))
  },
}

export default adminApi

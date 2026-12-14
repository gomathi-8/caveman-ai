// Every backend call lives here. Pages never talk to axios directly.
import axios from 'axios'

const http = axios.create({ baseURL: `${import.meta.env.VITE_API_URL || ''}/api`, timeout: 180000 })

export const apiKey = {
  get: () => { try { return sessionStorage.getItem('caveman-key') || '' } catch { return '' } },
  set: (v) => { try { sessionStorage.setItem('caveman-key', v) } catch { /* storage blocked */ } },
}

http.interceptors.request.use((config) => {
  if (apiKey.get()) config.headers['X-API-Key'] = apiKey.get()
  return config
})

export function errorMessage(error) {
  const detail = error.response?.data?.detail
  if (Array.isArray(detail)) return detail.map((d) => d.msg.replace('Value error, ', '')).join(' ')
  if (typeof detail === 'string') return detail
  return 'Cannot reach the backend. Start it on port 8000 and try again.'
}

const data = (p) => p.then((r) => r.data)
export const api = {
  health: () => data(http.get('/health')),
  metrics: () => data(http.get('/dashboard/metrics')),
  compress: (body) => data(http.post('/compress', body)),
  analyze: (body) => data(http.post('/analyze-tokens', body)),
  cost: (body) => data(http.post('/estimate-cost', body)),
  chat: (body) => data(http.post('/gateway/chat', body)),
  context: (body) => data(http.post('/context/manage', body)),
  benchmark: (body) => data(http.post('/benchmark', body)),
  history: () => data(http.get('/benchmark/history')),
  pricing: () => data(http.get('/settings/pricing')),
  savePricing: (pricing) => data(http.put('/settings/pricing', { pricing })),
}

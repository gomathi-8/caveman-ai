import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage } from '../services/api'

export function useAction(fn) {
  const [state, setState] = useState({ data: null, error: '', loading: false })
  const run = useCallback(async (...args) => {
    setState((s) => ({ ...s, error: '', loading: true }))
    try {
      const data = await fn(...args)
      setState({ data, error: '', loading: false })
      return data
    } catch (e) {
      setState((s) => ({ ...s, error: errorMessage(e), loading: false }))
      return null
    }
  }, [fn])
  return { ...state, run }
}

export function useModels() {
  const [pricing, setPricing] = useState({})
  useEffect(() => { api.pricing().then((r) => setPricing(r.pricing)).catch(() => {}) }, [])
  return { pricing, models: Object.keys(pricing).length ? Object.keys(pricing) : ['gpt-4o-mini'] }
}

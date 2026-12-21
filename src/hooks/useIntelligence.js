import { useState, useCallback } from 'react'

const API_BASE = '/api'

export function useRateSuggestion() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  const suggest = useCallback(async (keyword, { ministry, district, minValue, maxValue } = {}) => {
    setLoading(true)
    const params = new URLSearchParams({ mode: 'rate', keyword })
    if (ministry) params.set('ministry', ministry)
    if (district) params.set('district', district)
    if (minValue) params.set('minValue', minValue)
    if (maxValue) params.set('maxValue', maxValue)

    try {
      const res = await fetch(`${API_BASE}/intelligence?${params}`)
      const json = await res.json()
      setData(json)
      return json
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  return { data, loading, suggest }
}

export function useWinnerPredictor() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  const predict = useCallback(async (keyword, { ministry, district } = {}) => {
    setLoading(true)
    const params = new URLSearchParams({ mode: 'predict', keyword })
    if (ministry) params.set('ministry', ministry)
    if (district) params.set('district', district)

    try {
      const res = await fetch(`${API_BASE}/intelligence?${params}`)
      const json = await res.json()
      setData(json)
      return json
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  return { data, loading, predict }
}

export function useCompetitorProfile() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  const lookup = useCallback(async (winner, { keyword } = {}) => {
    setLoading(true)
    const params = new URLSearchParams({ mode: 'competitor', winner })
    if (keyword) params.set('keyword', keyword)

    try {
      const res = await fetch(`${API_BASE}/intelligence?${params}`)
      const json = await res.json()
      setData(json)
      return json
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  return { data, loading, lookup }
}

export function useSimilarAwards() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  const search = useCallback(async (keyword, limit = 20) => {
    setLoading(true)
    const params = new URLSearchParams({ mode: 'similar', keyword, limit: limit.toString() })

    try {
      const res = await fetch(`${API_BASE}/intelligence?${params}`)
      const json = await res.json()
      setData(json)
      return json
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  return { data, loading, search }
}

import { useState, useEffect, useCallback } from 'react'

const API_BASE = '/api'

export function useTenders(page = 1, keyword = '', pageSize = 25) {
  const [data, setData] = useState({ tenders: [], totalRecords: 0, totalPages: 0, loading: true, error: null })

  useEffect(() => {
    setData(d => ({ ...d, loading: true, error: null }))
    const params = new URLSearchParams({ page, size: pageSize, keyword })
    fetch(`${API_BASE}/tenders?${params}`)
      .then(r => r.ok ? r.json() : Promise.reject(new Error('Failed')))
      .then(json => setData({ ...json, loading: false, error: null }))
      .catch(err => setData(d => ({ ...d, loading: false, error: err.message })))
  }, [page, keyword, pageSize])

  return data
}

export function useAwards(page = 1, keyword = '', pageSize = 25) {
  const [data, setData] = useState({ awards: [], totalRecords: 0, totalPages: 0, loading: true, error: null })

  useEffect(() => {
    setData(d => ({ ...d, loading: true, error: null }))
    const params = new URLSearchParams({ page, size: pageSize, keyword })
    fetch(`${API_BASE}/awards?${params}`)
      .then(r => r.ok ? r.json() : Promise.reject(new Error('Failed')))
      .then(json => setData({ ...json, loading: false, error: null }))
      .catch(err => setData(d => ({ ...d, loading: false, error: err.message })))
  }, [page, keyword, pageSize])

  return data
}

export function useTenderDetail(tenderId, pkgLotId) {
  const [data, setData] = useState({ detail: null, loading: false, error: null })

  const load = useCallback(() => {
    if (!tenderId) return
    setData({ detail: null, loading: true, error: null })
    const params = new URLSearchParams({ id: tenderId })
    if (pkgLotId) params.set('pkgLotId', pkgLotId)
    fetch(`${API_BASE}/tender-detail?${params}`)
      .then(r => r.ok ? r.json() : Promise.reject(new Error('Failed')))
      .then(json => setData({ detail: json, loading: false, error: null }))
      .catch(err => setData({ detail: null, loading: false, error: err.message }))
  }, [tenderId, pkgLotId])

  useEffect(() => { load() }, [load])

  return data
}

export function useAwardDetail(pkgLotId, tenderId) {
  const [data, setData] = useState({ detail: null, loading: false, error: null })

  useEffect(() => {
    if (!pkgLotId || !tenderId) return
    setData({ detail: null, loading: true, error: null })
    fetch(`${API_BASE}/award-detail?pkgLotId=${pkgLotId}&tenderId=${tenderId}`)
      .then(r => r.ok ? r.json() : Promise.reject(new Error('Failed')))
      .then(json => setData({ detail: json, loading: false, error: null }))
      .catch(err => setData({ detail: null, loading: false, error: err.message }))
  }, [pkgLotId, tenderId])

  return data
}

import { useState, useCallback } from 'react'

const API_BASE = '/api'
const STORAGE_KEY = 'egp-session'

export function useSession() {
  const [session, setSession] = useState(() => localStorage.getItem(STORAGE_KEY) || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const login = useCallback(async (username, password) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      localStorage.setItem(STORAGE_KEY, data.session)
      setSession(data.session)
      return data.session
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const setSessionId = useCallback((id) => {
    localStorage.setItem(STORAGE_KEY, id)
    setSession(id)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setSession('')
  }, [])

  const fetchWithAuth = useCallback(async (url) => {
    if (!session) return null
    const sep = url.includes('?') ? '&' : '?'
    const res = await fetch(`${url}${sep}session=${session}`)
    if (res.status === 401) {
      logout()
      return null
    }
    return res.json()
  }, [session, logout])

  return { session, login, logout, setSessionId, fetchWithAuth, loading, error, isLoggedIn: !!session }
}

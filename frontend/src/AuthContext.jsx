import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { API_ROOT, readResponse } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '')
  const [user, setUser] = useState(null)
  const [userLoading, setUserLoading] = useState(Boolean(localStorage.getItem('token')))
  const [userError, setUserError] = useState('')

  const saveToken = useCallback((newToken) => {
    localStorage.setItem('token', newToken)
    setToken(newToken)
    setUser(null)
    setUserError('')
    setUserLoading(true)
  }, [])

  const clearToken = useCallback(() => {
    localStorage.removeItem('token')
    setToken('')
    setUser(null)
    setUserError('')
    setUserLoading(false)
  }, [])

  useEffect(() => {
    if (!token) {
      return
    }

    let cancelled = false
    async function loadUser() {
      try {
        const response = await fetch(`${API_ROOT}/users/me`, {
          headers: { Authorization: `Token ${token}` },
        })
        if (response.status === 401) {
          clearToken()
          return
        }
        const data = await readResponse(response)
        if (!response.ok) {
          throw new Error(data?.detail || 'Could not load account information.')
        }
        if (!cancelled) setUser(data)
      } catch (error) {
        if (!cancelled) {
          setUserError(error instanceof Error ? error.message : 'Could not connect to the server.')
        }
      } finally {
        if (!cancelled) setUserLoading(false)
      }
    }

    loadUser()
    return () => {
      cancelled = true
    }
  }, [token, clearToken])

  return (
    <AuthContext.Provider value={{ token, user, userLoading, userError, saveToken, clearToken }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

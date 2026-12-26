import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { API_ROOT, readResponse } from './api'
import Error from './pages/Error'

export default function AdminRoute({ children }) {
  const navigate = useNavigate()
  const { token, clearToken } = useAuth()
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    if (!token) {
      return
    }

    let cancelled = false

    async function verifyAdmin() {
      try {
        const response = await fetch(`${API_ROOT}/users/me`, {
          headers: { Authorization: `Token ${token}` },
        })

        if (response.status === 401) {
          clearToken()
          navigate('/login', { replace: true })
          return
        }

        const data = await readResponse(response)
        if (!response.ok) {
          if (!cancelled) {
            setStatus('error')
          }
          return
        }

        if (!cancelled) {
          setStatus(data.is_staff || data.is_admin ? 'allowed' : 'denied')
        }
      } catch {
        if (!cancelled) {
          setStatus('error')
        }
      }
    }

    verifyAdmin()
    return () => {
      cancelled = true
    }
  }, [token, clearToken, navigate])

  if (!token) {
    return <Navigate to="/login" replace />
  }
  if (status === 'loading') {
    return <p role="status" style={{ padding: '2rem', color: 'var(--text)' }}>Checking administrator access...</p>
  }
  if (status === 'denied') {
    return (
      <Error
        code={403}
        title="Access denied"
        message="This section is available to administrators only."
      />
    )
  }
  if (status === 'error') {
    return (
      <Error
        code={500}
        title="Could not verify access"
        message="The server could not verify your administrator account. Please try again."
      />
    )
  }
  return children
}

import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

export default function ProtectedRoute({ children }) {
  const { token, userLoading } = useAuth()
  if (token && userLoading) {
    return <p role="status" style={{ padding: '2rem', color: 'var(--text)' }}>Loading account...</p>
  }
  return token ? children : <Navigate to="/login" replace />
}
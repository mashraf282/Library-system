import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import ErrorPage from './pages/Error'

export default function AdminRoute({ children }) {
  const { token, user, userLoading, userError } = useAuth()

  if (!token) {
    return <Navigate to="/login" replace />
  }
  if (userLoading) {
    return <p role="status" style={{ padding: '2rem', color: 'var(--text)' }}>Checking administrator access...</p>
  }
  if (userError) {
    return (
      <ErrorPage
        code={500}
        title="Could not verify access"
        message={userError}
      />
    )
  }
  if (!user?.is_staff) {
    return (
      <ErrorPage
        code={403}
        title="Access denied"
        message="This section is available to administrators only."
      />
    )
  }
  return children
}

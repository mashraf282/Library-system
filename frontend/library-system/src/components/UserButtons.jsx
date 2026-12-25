import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { API_ROOT, getErrorMessage, getRequestError, readResponse } from '../api'
import styles from './UserButtons.module.css'

export default function UserButtons() {
  const navigate = useNavigate()
  const { token, clearToken } = useAuth()
  const [isAdmin, setIsAdmin] = useState(false)
  const [roleError, setRoleError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function loadRole() {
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
          throw new Error(getErrorMessage(data, 'Could not load account permissions.'))
        }
        if (!cancelled) setIsAdmin(Boolean(data.is_staff || data.is_admin))
      } catch (error) {
        if (!cancelled) {
          setRoleError(getRequestError(error, 'Could not load account permissions.'))
        }
      }
    }
    loadRole()
    return () => { cancelled = true }
  }, [token, clearToken, navigate])

  async function handleLogout() {
    if (token) {
      await fetch('http://127.0.0.1:8000/api/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Token ${token}`,
        },
      }).catch(() => {})
    }

    clearToken()
    navigate('/')
  }

  return (
    <>
    <div className={styles.group}>
      {!isAdmin && <Link className={`${styles.button} ${styles.profile}`} to="/cart">Cart</Link>}
      {isAdmin && (
        <>
          <Link className={`${styles.button} ${styles.profile}`} to="/admin/books">Manage books</Link>
          <Link className={`${styles.button} ${styles.profile}`} to="/admin/book-orders">Publisher orders</Link>
          <Link className={`${styles.button} ${styles.profile}`} to="/admin/reports">Reports</Link>
        </>
      )}
      <Link className={`${styles.button} ${styles.profile}`} to="/profile">
        Profile
      </Link>
      <button
        type="button"
        className={`${styles.button} ${styles.logout}`}
        onClick={handleLogout}
      >
        Log out
      </button>
    </div>
    {roleError && <span className={styles.roleError} role="alert">{roleError}</span>}
    </>
  )
}

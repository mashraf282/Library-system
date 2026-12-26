import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { API_ROOT, getErrorMessage, getRequestError, readResponse } from '../api'
import CartButton from './CartButton'
import styles from './UserButtons.module.css'

export default function UserButtons() {
  const navigate = useNavigate()
  const { token, user, userLoading, userError, clearToken } = useAuth()
  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLogoutError('')
    setLoggingOut(true)
    try {
      const response = await fetch(`${API_ROOT}/auth/logout`, {
        method: 'POST',
        headers: {
          Authorization: `Token ${token}`,
        },
      })
      if (response.status !== 401) {
        const data = await readResponse(response)
        if (!response.ok) throw new Error(getErrorMessage(data, 'Could not log out.'))
      }
    } catch (error) {
      setLogoutError(getRequestError(error))
      setLoggingOut(false)
      return
    }

    clearToken()
    navigate('/')
  }

  return (
    <>
    <div className={styles.group}>
      {!userLoading && user && !user.is_staff && <CartButton />}
      {!userLoading && user?.is_staff && (
        <>
          <Link className={`${styles.button} ${styles.profile}`} to="/admin/books">Manage books</Link>
          <Link className={`${styles.button} ${styles.profile}`} to="/admin/contributors">Manage contributors</Link>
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
        disabled={loggingOut}
      >
        {loggingOut ? 'Logging out...' : 'Log out'}
      </button>
    </div>
    {logoutError && <span className={styles.roleError} role="alert">{logoutError}</span>}
    {!userLoading && userError && <span className={styles.roleError} role="alert">{userError}</span>}
    </>
  )
}

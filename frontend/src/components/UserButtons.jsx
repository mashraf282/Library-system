import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { API_ROOT } from '../api'
import CartButton from './CartButton'
import styles from './UserButtons.module.css'

export default function UserButtons() {
  const navigate = useNavigate()
  const { token, user, userLoading, userError, clearToken } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    await fetch(`${API_ROOT}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Token ${token}` },
    }).catch(() => null)
    clearToken()
    navigate('/')
  }

  return (
    <>
    <div className={styles.group}>
      {!userLoading && user && !user.is_staff && <CartButton />}
      {!userLoading && user?.is_staff && (
        <Link className={`${styles.button} ${styles.profile}`} to="/admin/books">Admin panel</Link>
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
    {!userLoading && userError && <span className={styles.roleError} role="alert">{userError}</span>}
    </>
  )
}

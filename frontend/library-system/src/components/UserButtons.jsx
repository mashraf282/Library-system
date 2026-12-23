import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import styles from './UserButtons.module.css'

export default function UserButtons() {
  const navigate = useNavigate()
  const { token, clearToken } = useAuth()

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
    <div className={styles.group}>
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
  )
}

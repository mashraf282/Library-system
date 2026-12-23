import { Link, useNavigate } from 'react-router-dom'
import styles from './UserButtons.module.css'

export default function UserButtons({ onLogout }) {
  const navigate = useNavigate()

  function handleLogout() {
    if (onLogout) {
      onLogout()
    }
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

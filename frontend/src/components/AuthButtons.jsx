import { Link } from 'react-router-dom'
import styles from './AuthButtons.module.css'

export default function AuthButtons() {
  return (
    <div className={styles.group}>
      <Link className={`${styles.button} ${styles.login}`} to="/login">
        Log in
      </Link>
      <Link className={`${styles.button} ${styles.signup}`} to="/register">
        Sign up
      </Link>
    </div>
  )
}

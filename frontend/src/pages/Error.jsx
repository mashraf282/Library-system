import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import NavBar from '../components/NavBar'
import styles from './Error.module.css'

export default function Error({
  code = 404,
  title = 'Page not found',
  message = "The page you're looking for doesn't exist or has been moved.",
}) {
  const navigate = useNavigate()

  useEffect(() => {
    document.title = `Bookstore - ${code}`
  }, [code])

  return (
    <div className={styles.page}>
      <NavBar />

      <main className={styles.container}>
        <p className={styles.code}>{code}</p>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.message}>{message}</p>
        <div className={styles.actions}>
          <Link className={styles.primaryBtn} to="/">
            Back to home
          </Link>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => navigate(-1)}
          >
            Go back
          </button>
        </div>
      </main>
    </div>
  )
}

import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SearchBar from '../components/SearchBar'
import { useAuth } from '../AuthContext'
import styles from './Landing.module.css'
import NavBar from '../components/NavBar'
import BookShelf from '../components/BookShelf'



export default function Landing() {
  const navigate = useNavigate()
  const { token } = useAuth()

  useEffect(() => {
    document.title = 'Bookstore'
  }, [])

  function handleSearch(query) {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    navigate(`/search${params.size ? `?${params}` : ''}`)
  }

  return (
    <div className={styles.page}>
      <NavBar />

      <main className={styles.hero}>
        <div>
          <h1 className={styles.title}>Online Bookstore</h1>
          <p className={styles.subtitle}>
            Search the catalog, manage your shopping cart, place orders, and
            track past purchases from one account.
          </p>
          <div className={styles.heroActions}>
            <SearchBar onSearch={handleSearch} />
          </div>
          {!token && (
            <div className={styles.guestCard}>
              <p className={styles.guestText}>
                Browse the catalog freely. Create an account to buy books and track your orders.
              </p>
              <div className={styles.guestActions}>
                <Link className={styles.guestPrimary} to="/register">Sign up</Link>
                <Link className={styles.guestLink} to="/login">Log in</Link>
              </div>
            </div>
          )}
        </div>

        <BookShelf />
      </main>

    </div>
  )
}

import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import AuthButtons from '../components/AuthButtons'
import UserButtons from '../components/UserButtons'
import SearchBar from '../components/SearchBar'
import { useAuth } from '../AuthContext'
import styles from './Landing.module.css'



export default function Landing() {
  const { token, clearToken } = useAuth()

  useEffect(() => {
    document.title = 'Bookstore'
  }, [])

  function handleSearch(query) {
    // TODO: Implement search functionality
  }

  return (
    <div className={styles.page}>
      <header className={styles.navbar}>
        <Link className={styles.brand} to="/">
          Bookstore
        </Link>
        {token ? <UserButtons onLogout={clearToken} /> : <AuthButtons />}
      </header>

      <main className={styles.hero}>
        <div>
          <h1 className={styles.title}>Online Bookstore</h1>
          <p className={styles.subtitle}>
            Search the catalog, manage your shopping cart, place orders, and
            track past purchases from one account.
          </p>
          <div className={styles.heroActions}>
            {token ? (
              <SearchBar onSearch={handleSearch} />
            ) : (
              <>
                <Link className={styles.primaryBtn} to="/register">
                  Create Account
                </Link>
                <Link className={styles.secondaryBtn} to="/login">
                  Log in
                </Link>
              </>
            )}
          </div>
        </div>

        <div className={styles.heroPanel}>
          <div className={styles.heroTile}>
            <h2 className={styles.heroTileTitle}>Search Books</h2>
            <p className={styles.heroTileText}>
              Browse and look up available titles in the store catalog.
            </p>
          </div>

          <div className={styles.heroTile}>
            <h2 className={styles.heroTileTitle}>Shopping Cart</h2>
            <p className={styles.heroTileText}>
              Add books to your cart and review items before checking out.
            </p>
          </div>

          <div className={styles.heroTile}>
            <h2 className={styles.heroTileTitle}>Order History</h2>
            <p className={styles.heroTileText}>
              Check previous orders and purchases tied to your account.
            </p>
          </div>

          <div className={styles.heroTile}>
            <h2 className={styles.heroTileTitle}>Profile</h2>
            <p className={styles.heroTileText}>
              Update your account details and login information anytime.
            </p>
          </div>
        </div>
      </main>

      {!token && (
        <footer className={styles.banner}>
          Sign in or create an account to start browsing.
          <Link className={styles.bannerLink} to="/register">
            Sign up
          </Link>
        </footer>
      )}
    </div>
  )
}

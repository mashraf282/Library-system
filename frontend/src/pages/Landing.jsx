import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SearchBar from '../components/SearchBar'
import { useAuth } from '../AuthContext'
import styles from './Landing.module.css'
import NavBar from '../components/NavBar'



export default function Landing() {
  const navigate = useNavigate()
  const { token, user } = useAuth()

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
        </div>

        <div className={styles.heroPanel}>
          <Link className={styles.heroTile} to="/search">
            <h2 className={styles.heroTileTitle}>Search Books</h2>
            <p className={styles.heroTileText}>
              Browse and look up available titles in the store catalog.
            </p>
          </Link>

          {token && user && !user.is_staff && <Link className={styles.heroTile} to="/cart">
            <h2 className={styles.heroTileTitle}>Shopping Cart</h2>
            <p className={styles.heroTileText}>
              Add books to your cart and review items before checking out.
            </p>
          </Link>}

          {token && user && !user.is_staff && <Link className={styles.heroTile} to="/orders">
            <h2 className={styles.heroTileTitle}>Order History</h2>
            <p className={styles.heroTileText}>
              Check previous orders and purchases tied to your account.
            </p>
          </Link>}

          {token && <Link className={styles.heroTile} to="/profile">
            <h2 className={styles.heroTileTitle}>Profile</h2>
            <p className={styles.heroTileText}>
              Update your account details and login information anytime.
            </p>
          </Link>}
          {user?.is_staff && <Link className={styles.heroTile} to="/admin/books">
            <h2 className={styles.heroTileTitle}>Manage Books</h2>
            <p className={styles.heroTileText}>Manage catalog titles and stock.</p>
          </Link>}
          {user?.is_staff && <Link className={styles.heroTile} to="/admin/book-orders">
            <h2 className={styles.heroTileTitle}>Publisher Orders</h2>
            <p className={styles.heroTileText}>Review and confirm shipments.</p>
          </Link>}
          {user?.is_staff && <Link className={styles.heroTile} to="/admin/orders">
            <h2 className={styles.heroTileTitle}>User Orders</h2>
            <p className={styles.heroTileText}>Browse and search all customer orders.</p>
          </Link>}
          {user?.is_staff && <Link className={styles.heroTile} to="/admin/reports">
            <h2 className={styles.heroTileTitle}>Reports</h2>
            <p className={styles.heroTileText}>Review sales and catalog reports.</p>
          </Link>}
        </div>
      </main>

      {!token && (
        <footer className={styles.banner}>
          Browse the catalog freely. Sign in or create an account to purchase books.
          <Link className={styles.bannerLink} to="/register">
            Sign up
          </Link>
        </footer>
      )}
    </div>
  )
}

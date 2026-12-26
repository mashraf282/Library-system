import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import NavBar from '../components/NavBar'
import QuantityStepper from '../components/QuantityStepper'
import { API_ROOT, getErrorMessage, getRequestError, readResponse } from '../api'
import styles from './Catalog.module.css'

function showRelation(value) {
  if (Array.isArray(value)) {
    return value.map((entry) => typeof entry === 'string' ? entry : entry.name).filter(Boolean).join(', ')
  }
  if (value && typeof value === 'object') {
    return value.name || '—'
  }
  return value || '—'
}

export default function BookDetails() {
  const { id: bookId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { token, user, userLoading, userError, clearToken } = useAuth()
  const [book, setBook] = useState(null)
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [quantity, setQuantity] = useState(1)
  const [inCart, setInCart] = useState(0)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const requestedReturn = new URLSearchParams(location.search).get('from')
  const backToSearch = requestedReturn?.startsWith('/search') ? requestedReturn : '/search'

  useEffect(() => {
    document.title = book?.title ? `Bookstore - ${book.title}` : 'Bookstore - Book details'
  }, [book])

  useEffect(() => {
    let cancelled = false
    async function loadBook() {
      setLoading(true)
      setError('')
      const headers = token ? { Authorization: `Token ${token}` } : {}
      try {
        const response = await fetch(`${API_ROOT}/books/${encodeURIComponent(bookId)}`, { headers })
        const data = await readResponse(response)
        if (!response.ok) {
          throw new Error(getErrorMessage(data, 'Could not load this book.'))
        }
        if (!cancelled) {
          setBook(data)
          setQuantity(1)
        }
      } catch (loadError) {
        if (!cancelled) setError(getRequestError(loadError))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadBook()
    return () => { cancelled = true }
  }, [bookId, token])

  const accountRole = !token ? 'guest' : userLoading ? 'checking' : user ? (user.is_staff ? 'admin' : 'customer') : 'unknown'

  useEffect(() => {
    if (accountRole !== 'customer' || !book) return
    let cancelled = false
    async function loadCartQuantity() {
      try {
        const response = await fetch(`${API_ROOT}/cart`, {
          headers: { Authorization: `Token ${token}` },
        })
        const data = await readResponse(response)
        if (!response.ok || cancelled) return
        const line = (data?.items || []).find((item) => item.book === book.id)
        setInCart(line ? Number(line.quantity) : 0)
      } catch {
        if (!cancelled) setInCart(0)
      }
    }
    loadCartQuantity()
    return () => { cancelled = true }
  }, [accountRole, book, token])

  const available = book ? Math.max(0, Number(book.stock) - inCart) : 0

  async function addToCart() {
    setAdding(true)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`${API_ROOT}/cart/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({ isbn: book.isbn, quantity }),
      })
      if (response.status === 401) {
        clearToken()
        navigate('/login', { replace: true })
        return
      }
      const data = await readResponse(response)
      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Could not add this book to your cart.'))
      }
      setInCart((current) => current + quantity)
      setQuantity(1)
      setMessage('Added to your cart.')
    } catch (addError) {
      setError(getRequestError(addError))
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className={styles.page}>
      <NavBar />
      <main className={styles.container}>
        <Link className={styles.secondaryButton} to={backToSearch}>← Back to search</Link>
        {loading && <p className={styles.status} role="status">Loading book details...</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        {accountRole === 'unknown' && userError && <p className={styles.error} role="alert">{userError}</p>}
        {!loading && book && (
          <article className={styles.detailCard}>
            <div className={styles.bookTopline}>
              <span className={styles.category}>{book.category_name || 'Book'}</span>
              <span className={Number(book.stock) > 0 ? styles.available : styles.unavailable}>
                {Number(book.stock) > 0 ? `${book.stock} copies available` : 'Currently out of stock'}
              </span>
            </div>
            <h1 className={styles.title}>{book.title}</h1>
            <p className={styles.bookIsbn}>ISBN {book.isbn}</p>
            <dl className={styles.detailGrid}>
              <div><dt>Author(s)</dt><dd>{showRelation(book.authors_detail ?? book.authors ?? book.author)}</dd></div>
              <div><dt>Publisher</dt><dd>{book.publisher_name || showRelation(book.publisher)}</dd></div>
              <div><dt>Publication year</dt><dd>{book.publication_year || '—'}</dd></div>
              <div><dt>Category</dt><dd>{book.category_name || '—'}</dd></div>
              <div><dt>Price</dt><dd>${Number(book.price || 0).toFixed(2)}</dd></div>
              <div><dt>Stock</dt><dd>{book.stock ?? '—'}</dd></div>
            </dl>
            {message && <p className={styles.success} role="status">{message}</p>}
            <div className={styles.detailActions}>
              {accountRole === 'customer' && (
                <>
                  <div className={styles.quantityField}>
                    <span>Quantity</span>
                    <QuantityStepper
                      value={quantity}
                      max={available}
                      disabled={available <= 0}
                      label="quantity"
                      size="large"
                      onChange={setQuantity}
                    />
                  </div>
                  <button className={styles.primaryButton} type="button"
                    disabled={adding || available <= 0 || userLoading}
                    onClick={addToCart}>
                    {adding ? 'Adding...' : 'Add to cart'}
                  </button>
                </>
              )}
              {accountRole === 'customer' && inCart > 0 && (
                <p className={styles.notice}>
                  {available > 0
                    ? `You have ${inCart} in your cart, so you can add up to ${available} more.`
                    : `You have ${inCart} in your cart, which is all the stock there is.`}
                </p>
              )}
              {accountRole === 'guest' && <Link className={styles.primaryButton} to="/login">Log in to add to cart</Link>}
              {accountRole === 'admin' && (
                <Link className={styles.primaryButton} to={`/admin/books?isbn=${encodeURIComponent(book.isbn)}`}>
                  Edit book
                </Link>
              )}
              {accountRole === 'checking' && <p className={styles.notice}>Checking account...</p>}
              {accountRole === 'unknown' && !userError && <p className={styles.notice}>Could not verify account access.</p>}
            </div>
          </article>
        )}
      </main>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import NavBar from '../components/NavBar'
import { API_ROOT, getErrorMessage, getRequestError, getResults, readResponse } from '../api'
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
  const { isbn: bookId } = useParams()
  const navigate = useNavigate()
  const { token, clearToken } = useAuth()
  const [book, setBook] = useState(null)
  const [role, setRole] = useState(token ? 'checking' : 'guest')
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [relations, setRelations] = useState({ publisher: {}, category: {} })

  useEffect(() => {
    document.title = book?.title ? `Bookstore - ${book.title}` : 'Bookstore - Book details'
  }, [book])

  useEffect(() => {
    let cancelled = false
    async function loadBook() {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(`${API_ROOT}/books/${encodeURIComponent(bookId)}`)
        const data = await readResponse(response)
        if (!response.ok) {
          throw new Error(getErrorMessage(data, 'Could not load this book.'))
        }
        if (!cancelled) {
          setBook(data)
          const [publishersResponse, categoriesResponse] = await Promise.all([
            fetch(`${API_ROOT}/publishers`),
            fetch(`${API_ROOT}/categories`),
          ])
          const publishersData = await readResponse(publishersResponse)
          const categoriesData = await readResponse(categoriesResponse)
          if (!publishersResponse.ok || !categoriesResponse.ok) {
            return
          }
          const publishers = Array.isArray(publishersData?.results)
            ? publishersData.results
            : getResults(publishersData)
          const categories = Array.isArray(categoriesData?.results)
            ? categoriesData.results
            : getResults(categoriesData)
          setRelations({
            publisher: Object.fromEntries(publishers.map((item) => [item.id, item.name])),
            category: Object.fromEntries(categories.map((item) => [item.id, item.name])),
          })
        }
      } catch (loadError) {
        if (!cancelled) setError(getRequestError(loadError))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadBook()
    return () => { cancelled = true }
  }, [bookId])

  useEffect(() => {
    if (!token) {
      return
    }
    let cancelled = false
    async function loadRole() {
      try {
        const response = await fetch(`${API_ROOT}/users/me`, {
          headers: { Authorization: `Token ${token}` },
        })
        if (response.status === 401) {
          clearToken()
          navigate('/login', { replace: true })
          return
        }
        const data = await readResponse(response)
        if (!response.ok) {
          throw new Error(getErrorMessage(data, 'Could not verify account access.'))
        }
        if (!cancelled) setRole(data.is_staff || data.is_admin ? 'admin' : 'customer')
      } catch (roleError) {
        if (!cancelled) {
          setRole('unknown')
          setError(getRequestError(roleError, 'Could not verify account access.'))
        }
      }
    }
    loadRole()
    return () => { cancelled = true }
  }, [token, clearToken, navigate])

  const accountRole = token ? role : 'guest'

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
        body: JSON.stringify({ isbn: book.isbn, quantity: 1 }),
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
        <Link className={styles.secondaryButton} to="/search">← Back to search</Link>
        {loading && <p className={styles.status} role="status">Loading book details...</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        {!loading && book && (
          <article className={styles.detailCard}>
            <div className={styles.bookTopline}>
              <span className={styles.category}>{book.category || 'Book'}</span>
              <span className={Number(book.stock) > 0 ? styles.available : styles.unavailable}>
                {Number(book.stock) > 0 ? `${book.stock} copies available` : 'Currently out of stock'}
              </span>
            </div>
            <h1 className={styles.title}>{book.title}</h1>
            <p className={styles.bookIsbn}>ISBN {book.isbn}</p>
            <dl className={styles.detailGrid}>
              <div><dt>Author(s)</dt><dd>{showRelation(book.authors_detail ?? book.authors ?? book.author)}</dd></div>
              <div><dt>Publisher</dt><dd>{relations.publisher[book.publisher] ?? showRelation(book.publisher)}</dd></div>
              <div><dt>Publication year</dt><dd>{book.publication_year || '—'}</dd></div>
              <div><dt>Category</dt><dd>{relations.category[book.category] ?? (book.category || '—')}</dd></div>
              <div><dt>Price</dt><dd>${Number(book.price || 0).toFixed(2)}</dd></div>
              <div><dt>Stock</dt><dd>{book.stock ?? '—'}</dd></div>
            </dl>
            {message && <p className={styles.success} role="status">{message}</p>}
            <div className={styles.detailActions}>
              {accountRole === 'customer' && (
                <button className={styles.primaryButton} type="button" disabled={adding || Number(book.stock) <= 0} onClick={addToCart}>
                  {adding ? 'Adding...' : 'Add to cart'}
                </button>
              )}
              {accountRole === 'guest' && <Link className={styles.primaryButton} to="/login">Log in to add to cart</Link>}
              {accountRole === 'admin' && (
                <Link className={styles.primaryButton} to={`/admin/books?isbn=${encodeURIComponent(book.isbn)}`}>
                  Edit book
                </Link>
              )}
              {accountRole === 'unknown' && <p className={styles.notice}>Sign in again to use account actions.</p>}
            </div>
          </article>
        )}
      </main>
    </div>
  )
}

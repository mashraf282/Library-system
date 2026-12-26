import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import NavBar from '../components/NavBar'
import styles from './OrderHistory.module.css'

function getErrorMessage(data, fallback) {
  const [, messages] = Object.entries(data)[0] || []
  const firstMessage = Array.isArray(messages) ? messages[0] : messages

  if (!firstMessage) {
    return fallback
  }
  return firstMessage
}

function formatDate(value) {
  if (!value) {
    return '—'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatMoney(value) {
  const amount = Number(value)
  return Number.isNaN(amount) ? '0.00' : amount.toFixed(2)
}

export default function OrderHistory() {
  const navigate = useNavigate()
  const { token, clearToken } = useAuth()

  const [userId, setUserId] = useState(null)
  const [orders, setOrders] = useState([])
  const [count, setCount] = useState(0)
  const [hasNext, setHasNext] = useState(false)
  const [hasPrevious, setHasPrevious] = useState(false)
  const [page, setPage] = useState(1)

  const [searchInput, setSearchInput] = useState('')
  const [startInput, setStartInput] = useState('')
  const [endInput, setEndInput] = useState('')
  const [filters, setFilters] = useState({ q: '', start: '', end: '' })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'Bookstore - Order History'
  }, [])

  useEffect(() => {
    if (!token) {
      return
    }

    let cancelled = false

    async function loadUser() {
      setLoading(true)
      setError('')

      try {
        const response = await fetch('http://127.0.0.1:8000/api/users/me', {
          headers: {
            Authorization: `Token ${token}`,
          },
        })

        if (response.status === 401) {
          clearToken()
          navigate('/login', { replace: true })
          return
        }

        const data = await response.json().catch(() => ({}))

        if (!response.ok) {
          if (!cancelled) {
            setError(getErrorMessage(data, 'Failed to load user details.'))
            setLoading(false)
          }
          return
        }

        if (!cancelled) {
          setUserId(data.id)
        }
      } catch {
        if (!cancelled) {
          setError('Could not connect to the server.')
          setLoading(false)
        }
      }
    }

    loadUser()

    return () => {
      cancelled = true
    }
  }, [token, clearToken, navigate])

  useEffect(() => {
    if (!token || userId === null) {
      return
    }

    let cancelled = false

    async function loadOrders() {
      setLoading(true)
      setError('')

      const params = new URLSearchParams()
      params.set('user', String(userId))
      params.set('page', String(page))

      if (filters.q) {
        params.set('q', filters.q)
      }
      if (filters.start) {
        params.set('start', filters.start)
      }
      if (filters.end) {
        params.set('end', filters.end)
      }

      try {
        const response = await fetch(
          `http://127.0.0.1:8000/api/user_orders?${params.toString()}`,
          {
            headers: {
              Authorization: `Token ${token}`,
            },
          }
        )

        if (response.status === 401) {
          clearToken()
          navigate('/login', { replace: true })
          return
        }

        const data = await response.json().catch(() => ({}))

        if (!response.ok) {
          if (!cancelled) {
            setError(getErrorMessage(data, 'Failed to load order history.'))
            setOrders([])
            setCount(0)
            setHasNext(false)
            setHasPrevious(false)
          }
          return
        }

        if (!cancelled) {
          setOrders(Array.isArray(data.results) ? data.results : [])
          setCount(typeof data.count === 'number' ? data.count : 0)
          setHasNext(Boolean(data.next))
          setHasPrevious(Boolean(data.previous))
        }
      } catch {
        if (!cancelled) {
          setError('Could not connect to the server.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadOrders()

    return () => {
      cancelled = true
    }
  }, [token, userId, page, filters, clearToken, navigate])

  if (!token) {
    return <Navigate to="/login" replace />
  }

  const hasActiveFilters = Boolean(filters.q || filters.start || filters.end)

  function handleFilterSubmit(event) {
    event.preventDefault()

    if (startInput && endInput && startInput > endInput) {
      setError('Start date cannot be after end date.')
      return
    }

    setError('')
    setPage(1)
    setFilters({
      q: searchInput.trim(),
      start: startInput,
      end: endInput,
    })
  }

  function handleResetFilters() {
    setError('')
    setSearchInput('')
    setStartInput('')
    setEndInput('')
    setPage(1)
    setFilters({ q: '', start: '', end: '' })
  }

  return (
    <div className={styles.page}>
      <NavBar />

      <main className={styles.container}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Order History</h1>
            {!loading && !error && (
              <p className={styles.count}>
                {count === 1 ? '1 order' : `${count} orders`}
              </p>
            )}
          </div>
          <Link className={styles.backLink} to="/profile">
            Back to profile
          </Link>
        </div>

        <form className={styles.filters} onSubmit={handleFilterSubmit}>
          <div className={styles.filterGroup}>
            <label className={styles.label} htmlFor="order-search">
              Search
            </label>
            <input
              id="order-search"
              type="text"
              className={styles.input}
              placeholder="Book title or ISBN"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.label} htmlFor="order-start">
              From
            </label>
            <input
              id="order-start"
              type="date"
              className={styles.input}
              value={startInput}
              onChange={(event) => setStartInput(event.target.value)}
            />
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.label} htmlFor="order-end">
              To
            </label>
            <input
              id="order-end"
              type="date"
              className={styles.input}
              value={endInput}
              onChange={(event) => setEndInput(event.target.value)}
            />
          </div>

          <div className={styles.filterActions}>
            <button type="submit" className={styles.primaryBtn} disabled={loading}>
              Filter
            </button>
            {(hasActiveFilters || searchInput || startInput || endInput) && (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={handleResetFilters}
                disabled={loading}
              >
                Clear
              </button>
            )}
          </div>
        </form>

        {error && <p className={styles.error}>{error}</p>}

        {loading && <p className={styles.status}>Loading orders...</p>}

        {!loading && !error && orders.length === 0 && (
          <div className={styles.empty}>
            <p className={styles.status}>
              {hasActiveFilters
                ? 'No orders match your filters.'
                : "You haven't placed any orders yet."}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={handleResetFilters}
              >
                Clear filters
              </button>
            ) : (
              <Link className={styles.secondaryBtn} to="/">
                Browse books
              </Link>
            )}
          </div>
        )}

        {!loading && !error && orders.length > 0 && (
          <ul className={styles.orderList}>
            {orders.map((order) => {
              const orderItems = Array.isArray(order.items) ? order.items : []

              return (
                <li key={order.id} className={styles.orderCard}>
                  <div className={styles.orderHeader}>
                    <div className={styles.orderMeta}>
                      <h2 className={styles.orderId}>Order #{order.id}</h2>
                      <p className={styles.orderDate}>
                        {formatDate(order.order_date)}
                      </p>
                    </div>
                    <div className={styles.orderTotal}>
                      <span className={styles.totalLabel}>Total</span>
                      <span className={styles.totalValue}>
                        ${formatMoney(order.total)}
                      </span>
                    </div>
                  </div>

                  {orderItems.length > 0 && (
                    <div className={styles.items}>
                      <div className={styles.itemsHeader}>
                        <span>Book</span>
                        <span className={styles.alignRight}>Unit price</span>
                        <span className={styles.alignCenter}>Qty</span>
                        <span className={styles.alignRight}>Line total</span>
                      </div>

                      {orderItems.map((item) => (
                        <div
                          key={`${order.id}-${item.isbn}`}
                          className={styles.itemRow}
                        >
                          <div className={styles.bookInfo}>
                            <span className={styles.bookTitle}>{item.title}</span>
                            <span className={styles.bookIsbn}>
                              ISBN: {item.isbn}
                            </span>
                          </div>
                          <span className={styles.itemCell}>
                            <span className={styles.mobileLabel}>Price: </span>$
                            {formatMoney(item.unit_price)}
                          </span>
                          <span className={`${styles.itemCell} ${styles.alignCenter}`}>
                            <span className={styles.mobileLabel}>Qty: </span>
                            {item.quantity}
                          </span>
                          <span
                            className={`${styles.itemCell} ${styles.lineTotal} ${styles.alignRight}`}
                          >
                            <span className={styles.mobileLabel}>Subtotal: </span>$
                            {formatMoney(item.line_total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {!loading && !error && (hasPrevious || hasNext || page > 1) && (
          <div className={styles.pagination}>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={!hasPrevious}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              Previous
            </button>
            <span className={styles.pageNumber}>Page {page}</span>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={!hasNext}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Next
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
import { useEffect, useState } from 'react'
import AdminPageLayout from '../components/AdminPageLayout'
import { API_ROOT, getErrorMessage, getRequestError, getResults, readResponse } from '../api'
import { useAuth } from '../AuthContext'
import styles from './Admin.module.css'

function formatDate(value) {
  if (!value) return '—'
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value)
  const date = new Date(dateOnly ? `${value}T00:00:00` : value)
  if (Number.isNaN(date.getTime())) return '—'
  return dateOnly ? date.toLocaleDateString() : date.toLocaleString()
}

export default function PublisherOrders() {
  const { token, clearToken } = useAuth()
  const [status, setStatus] = useState('pending')
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState('')
  const [orders, setOrders] = useState([])
  const [page, setPage] = useState(1)
  const [hasNext, setHasNext] = useState(false)
  const [hasPrevious, setHasPrevious] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => { document.title = 'Bookstore - Publisher orders' }, [])

  useEffect(() => {
    let cancelled = false
    async function loadOrders() {
      setLoading(true)
      setError('')
      const params = new URLSearchParams({ page: String(page) })
      if (status) params.set('status', status)
      if (query) params.set('q', query)
      try {
        const response = await fetch(`${API_ROOT}/book_orders?${params}`, {
          headers: { Authorization: `Token ${token}` },
        })
        if (response.status === 401) {
          clearToken()
          return
        }
        const data = await readResponse(response)
        if (!response.ok) throw new Error(getErrorMessage(data, 'Could not load publisher orders.'))
        if (!cancelled) {
          setOrders(getResults(data))
          setHasNext(Boolean(data?.next))
          setHasPrevious(Boolean(data?.previous))
        }
      } catch (loadError) {
        if (!cancelled) {
          setOrders([])
          setError(getRequestError(loadError))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadOrders()
    return () => { cancelled = true }
  }, [token, clearToken, status, query, page])

  async function confirmOrder(order) {
    setBusyId(order.id)
    setError('')
    setSuccess('')
    try {
      const response = await fetch(`${API_ROOT}/book_orders/${order.id}/receive`, {
        method: 'POST',
        headers: { Authorization: `Token ${token}` },
      })
      if (response.status === 401) {
        clearToken()
        return
      }
      const data = await readResponse(response)
      if (!response.ok) throw new Error(getErrorMessage(data, 'Could not confirm this order.'))
      setSuccess(`Publisher order #${order.id} received; quantity added to stock.`)
      setOrders((current) => status === 'pending'
        ? current.filter((entry) => entry.id !== order.id)
        : current.map((entry) => entry.id === order.id ? { ...entry, ...data } : entry))
    } catch (confirmError) {
      setError(getRequestError(confirmError))
    } finally {
      setBusyId(null)
    }
  }

  function submitSearch(event) {
    event.preventDefault()
    setPage(1)
    setQuery(searchInput.trim())
  }

  return (
    <AdminPageLayout title="Publisher orders">
      <p className={styles.helpText}>Orders are created automatically when a stock update crosses below a book's reorder threshold. Confirm an order when the publisher shipment arrives.</p>
      <section className={styles.panel}>
        <div className={styles.toolbar}>
          <form className={`${styles.inlineForm} ${styles.searchBar}`} onSubmit={submitSearch}>
            <input aria-label="Search publisher orders" value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)} placeholder="Search by ISBN or title" />
            <button type="submit" className={styles.primaryButton}>Search</button>
          </form>
          <select aria-label="Order status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
            <option value="pending">Pending</option>
            <option value="received">Received</option>
            <option value="">All statuses</option>
          </select>
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        {success && <p className={styles.success} role="status">{success}</p>}
        {loading && <p className={styles.muted} role="status">Loading publisher orders...</p>}
        {!loading && !error && orders.length === 0 && <p className={styles.empty}>No publisher orders match these filters.</p>}
        {!loading && orders.length > 0 && (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>Order</th><th>Book</th><th>Quantity</th><th>Order date</th><th>Received date</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {orders.map((order) => {
                  const pending = String(order.status).toLowerCase() === 'pending'
                  return (
                    <tr key={order.id}>
                      <td>#{order.id}</td>
                      <td>{order.title || 'Title unavailable'}<small>{order.isbn || '—'}</small></td>
                      <td>{order.quantity ?? '—'}</td>
                      <td>{formatDate(order.order_date)}</td>
                      <td>{formatDate(order.received_date)}</td>
                      <td><span className={pending ? styles.pendingBadge : styles.confirmedBadge}>{order.status || '—'}</span></td>
                      <td>{pending ? <button className={styles.primaryButton} type="button" disabled={busyId === order.id} onClick={() => confirmOrder(order)}>{busyId === order.id ? 'Confirming...' : 'Confirm received'}</button> : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {!loading && (hasPrevious || hasNext) && (
          <nav className={styles.pagination} aria-label="Publisher order pages">
            <button className={styles.secondaryButton} type="button" disabled={!hasPrevious} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
            <span>Page {page}</span>
            <button className={styles.secondaryButton} type="button" disabled={!hasNext} onClick={() => setPage((current) => current + 1)}>Next</button>
          </nav>
        )}
      </section>
    </AdminPageLayout>
  )
}

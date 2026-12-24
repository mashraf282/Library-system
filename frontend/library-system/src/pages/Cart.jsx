import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import UserButtons from '../components/UserButtons'
import styles from './Cart.module.css'

function getErrorMessage(data, fallback) {
  const [field, messages] = Object.entries(data)[0] || []
  const firstMessage = Array.isArray(messages) ? messages[0] : messages

  if (!firstMessage) {
    return fallback
  }
    return firstMessage
}

export default function Cart() {
  const navigate = useNavigate()
  const { token, clearToken } = useAuth()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    document.title = 'Bookstore - Cart'
  }, [])

  useEffect(() => {
    if (!token) {
      return
    }

    async function loadCart() {
      try {
        const response = await fetch('http://127.0.0.1:8000/api/cart', {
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
          setError(getErrorMessage(data, 'Failed to load cart.'))
          return
        }

        setItems(Array.isArray(data) ? data : data.items || [])
      } catch {
        setError('Could not connect to the server.')
      } finally {
        setLoading(false)
      }
    }

    loadCart()
  }, [token, clearToken, navigate])

  if (!token) {
    return <Navigate to="/login" replace />
  }

  async function handleUpdateQuantity(item, newQuantity) {
    if (newQuantity < 1) {
      handleRemove(item.id)
      return
    }

    setError('')
    setBusyId(item.id)

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/cart/items/${item.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({
          quantity: newQuantity,
        }),
      })

      if (response.status === 401) {
        clearToken()
        navigate('/login', { replace: true })
        return
      }

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        setError(getErrorMessage(data, 'Failed to update quantity.'))
        return
      }

      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, quantity: newQuantity } : entry
        )
      )

    } catch {
      setError('Could not connect to the server.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleRemove(itemId) {
    setError('')
    setBusyId(itemId)

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/cart/items/${itemId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Token ${token}`,
        },
      })

      if (response.status === 401) {
        clearToken()
        navigate('/login', { replace: true })
        return
      }

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        setError(getErrorMessage(data, 'Failed to remove item.'))
        return
      }

      setItems((prev) => prev.filter((entry) => entry.id !== itemId))
    } catch {
      setError('Could not connect to the server.')
    } finally {
      setBusyId(null)
    }
  }

  const total = items.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  )

  return (
    <div className={styles.page}>
      <nav className={styles.navbar}>
        <Link className={styles.brand} to="/">
          Bookstore
        </Link>
        <UserButtons />
      </nav>

      <main className={styles.container}>
        <h1 className={styles.title}>Shopping Cart</h1>

        {error && <p className={styles.error}>{error}</p>}

        {loading && <p className={styles.status}>Loading cart...</p>}

        {!loading && items.length === 0 && (
          <div className={styles.empty}>
            <p className={styles.status}>Your cart is empty.</p>
            <Link className={styles.secondaryBtn} to="/">
              Browse books
            </Link>
          </div>
        )}

        {!loading && items.length > 0 && (
          <ul className={styles.list}>
            {items.map((item) => {
              const unitPrice = Number(item.price)
              const itemTotal = unitPrice * item.quantity
              const isBusy = busyId === item.id

              return (
                <li key={item.id} className={styles.item}>
                  <div className={styles.itemInfo}>
                    <h2 className={styles.itemTitle}>{item.title}</h2>
                    <p className={styles.itemPrice}>
                      ${unitPrice.toFixed(2)} each
                    </p>
                  </div>

                  <div className={styles.qtyControls}>
                    <button
                      type="button"
                      className={styles.qtyBtn}
                      aria-label={`Decrease quantity of ${item.title}`}
                      disabled={isBusy || item.quantity <= 1}
                      onClick={() => handleUpdateQuantity(item, item.quantity - 1)}
                    >
                      -
                    </button>
                    <span className={styles.qtyValue}>{item.quantity}</span>
                    <button
                      type="button"
                      className={styles.qtyBtn}
                      aria-label={`Increase quantity of ${item.title}`}
                      disabled={isBusy}
                      onClick={() => handleUpdateQuantity(item, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>

                  <p className={styles.itemTotal}>${itemTotal.toFixed(2)}</p>

                  <button
                    type="button"
                    className={styles.removeBtn}
                    disabled={isBusy}
                    onClick={() => handleRemove(item.id)}
                  >
                    Remove
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        <div className={styles.summary}>
          <div className={styles.totalRow}>
            <span>Total</span>
            <span className={styles.totalAmount}>${total.toFixed(2)}</span>
          </div>
          <button
            type="button"
            className={styles.checkoutBtn}
            disabled={loading || items.length === 0 || busyId !== null}
            onClick={() => navigate('/checkout')}
          >
            Check out
          </button>
        </div>
      </main>
    </div>
  )
}
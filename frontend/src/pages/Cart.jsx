import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import styles from './Cart.module.css'
import NavBar from '../components/NavBar'
import QuantityStepper from '../components/QuantityStepper'
import { API_ROOT, getErrorMessage, getRequestError, readResponse } from '../api'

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
        const response = await fetch(`${API_ROOT}/cart`, {
          headers: {
            Authorization: `Token ${token}`,
          },
        })

        if (response.status === 401) {
          clearToken()
          navigate('/login', { replace: true })
          return
        }

        const data = await readResponse(response)

        if (!response.ok) {
          setError(getErrorMessage(data, 'Failed to load cart.'))
          return
        }

        setItems(Array.isArray(data) ? data : data.items || [])
      } catch (loadError) {
        setError(getRequestError(loadError))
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
      handleRemove(item.isbn)
      return
    }

    setError('')
    setBusyId(item.isbn)

    try {
      const response = await fetch(`${API_ROOT}/cart/items/${encodeURIComponent(item.isbn)}`, {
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
        const data = await readResponse(response)
        setError(getErrorMessage(data, 'Failed to update quantity.'))
        return
      }

      setItems((prev) =>
        prev.map((entry) =>
          entry.isbn === item.isbn ? { ...entry, quantity: newQuantity, line_total: (Number(entry.unit_price) * newQuantity).toFixed(2) } : entry
        )
      )

    } catch (updateError) {
      setError(getRequestError(updateError))
    } finally {
      setBusyId(null)
    }
  }

  async function handleRemove(isbn) {
    setError('')
    setBusyId(isbn)

    try {
      const response = await fetch(`${API_ROOT}/cart/items/${encodeURIComponent(isbn)}`, {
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
        const data = await readResponse(response)
        setError(getErrorMessage(data, 'Failed to remove item.'))
        return
      }

      setItems((prev) => prev.filter((entry) => entry.isbn !== isbn))
    } catch (removeError) {
      setError(getRequestError(removeError))
    } finally {
      setBusyId(null)
    }
  }

  const overStock = items.filter((item) => Number(item.quantity) > Number(item.stock))

  const total = items.reduce(
    (sum, item) => sum + Number(item.unit_price) * item.quantity,
    0
  )

  return (
    <div className={styles.page}>
      <NavBar />

      <main className={styles.container}>
        <h1 className={styles.title}>Shopping Cart</h1>

        {error && <p className={styles.error}>{error}</p>}

        {loading && <p className={styles.status}>Loading cart...</p>}

        {!loading && items.length === 0 && (
          <div className={styles.empty}>
            <p className={styles.status}>Your cart is empty.</p>
            <Link className={styles.secondaryBtn} to="/search">
              Browse books
            </Link>
          </div>
        )}

        {!loading && items.length > 0 && (
          <ul className={styles.list}>
            {items.map((item) => {
              const unitPrice = Number(item.unit_price)
              const itemTotal = unitPrice * item.quantity
              const isBusy = busyId === item.isbn
              const stock = Number(item.stock)

              return (
                <li                 key={item.isbn} className={styles.item}>
                  <div className={styles.itemInfo}>
                    <h2 className={styles.itemTitle}>
                      <Link className={styles.itemLink} to={`/books/${encodeURIComponent(item.book)}`}>{item.title}</Link>
                    </h2>
                    <p className={styles.itemPrice}>
                      ${unitPrice.toFixed(2)} each
                    </p>
                    {item.quantity > stock && (
                      <p className={styles.stockWarning}>
                        {stock > 0
                          ? `Only ${stock} in stock. Lower the quantity to check out.`
                          : 'Out of stock. Remove it to check out.'}
                      </p>
                    )}
                  </div>

                  <QuantityStepper
                    value={item.quantity}
                    max={stock}
                    disabled={isBusy}
                    label={`quantity of ${item.title}`}
                    onChange={(quantity) => handleUpdateQuantity(item, quantity)}
                  />

                  <p className={styles.itemTotal}>${itemTotal.toFixed(2)}</p>

                  <button
                    type="button"
                    className={styles.removeBtn}
                    disabled={isBusy}
                    onClick={() => handleRemove(item.isbn)}
                  >
                    Remove
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        {!loading && overStock.length > 0 && (
          <p className={styles.error}>
            Some books in your cart don't have enough stock. Update them before checking out.
          </p>
        )}

        {!loading && items.length > 0 && <div className={styles.summary}>
          <div className={styles.totalRow}>
            <span>Total</span>
            <span className={styles.totalAmount}>${total.toFixed(2)}</span>
          </div>
          <button
            type="button"
            className={styles.checkoutBtn}
            disabled={loading || items.length === 0 || busyId !== null || overStock.length > 0}
            onClick={() => navigate('/checkout')}
          >
            Check out
          </button>
        </div>}
      </main>
    </div>
  )
}
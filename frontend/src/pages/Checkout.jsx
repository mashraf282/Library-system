import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import NavBar from '../components/NavBar'
import { API_ROOT, getErrorMessage, getRequestError, readResponse } from '../api'
import styles from './Checkout.module.css'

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

export default function Checkout() {
  const navigate = useNavigate()
  const { token, clearToken } = useAuth()

  const [cartItems, setCartItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [cardNumber, setCardNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [createdOrder, setCreatedOrder] = useState(null)

  useEffect(() => {
    document.title = createdOrder
      ? 'Bookstore - Order Confirmed'
      : 'Bookstore - Checkout'
  }, [createdOrder])

  useEffect(() => {
    if (!token) {
      return
    }

    let cancelled = false

    async function loadCart() {
      setLoading(true)
      setError('')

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
          if (!cancelled) {
            setError(getErrorMessage(data, 'Failed to load cart.'))
          }
          return
        }

        const items = Array.isArray(data)
          ? data
          : Array.isArray(data.items)
            ? data.items
            : []

        if (!cancelled) {
          setCartItems(items)
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(getRequestError(loadError))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadCart()

    return () => {
      cancelled = true
    }
  }, [token, clearToken, navigate])

  if (!token) {
    return <Navigate to="/login" replace />
  }

  const cartTotal = cartItems.reduce(
    (sum, item) => sum + (Number(item.unit_price ?? item.price) || 0) * (Number(item.quantity) || 0),
    0
  )

  const overStock = cartItems.filter((item) => Number(item.quantity) > Number(item.stock))

  function handleCardChange(event) {
    setCardNumber(event.target.value.replace(/[^\d\s-]/g, ''))
  }

  function handleExpiryChange(event) {
    const digits = event.target.value.replace(/\D/g, '').slice(0, 4)
    if (digits.length > 2) {
      setExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`)
    } else {
      setExpiry(digits)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const cleanedCard = cardNumber.replace(/[\s-]+/g, '')
    if (!cleanedCard) {
      setError('Enter your card number.')
      return
    }

    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      setError('Enter expiry date in MM/YY format.')
      return
    }

    setSubmitting(true)

    try {
      const response = await fetch(`${API_ROOT}/user_orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({
          card_number: cleanedCard,
          expiry,
        }),
      })

      if (response.status === 401) {
        clearToken()
        navigate('/login', { replace: true })
        return
      }

      const data = await readResponse(response)

      if (!response.ok) {
        const problemTitles = (data?.isbns || []).map((isbn) =>
          cartItems.find((item) => item.isbn === isbn)?.title || isbn)
        setError(problemTitles.length > 0
          ? `These books are unavailable or don't have enough stock: ${problemTitles.join(', ')}. Update your cart and try again.`
          : getErrorMessage(data, 'Failed to place order.'))
        return
      }

      setCreatedOrder(data)
      setCartItems([])
      setCardNumber('')
      setExpiry('')
    } catch (checkoutError) {
      setError(getRequestError(checkoutError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={styles.page}>
      <NavBar />

      <main className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.title}>
            {createdOrder ? 'Order Confirmed' : 'Checkout'}
          </h1>
          {!createdOrder && (
            <Link className={styles.secondaryBtn} to="/cart">
              Back to cart
            </Link>
          )}
        </div>

        {error && <p className={styles.error}>{error}</p>}

        {createdOrder && (
          <div className={styles.confirmation}>
            <p className={styles.success}>
              Your order has been placed successfully.
            </p>

            <div className={styles.orderCard}>
              <div className={styles.orderHeader}>
                <div className={styles.orderMeta}>
                  <h2 className={styles.orderId}>Order #{createdOrder.id}</h2>
                  <p className={styles.orderDate}>
                    {formatDate(createdOrder.order_date)}
                  </p>
                </div>
                <div className={styles.orderTotal}>
                  <span className={styles.totalLabel}>Total</span>
                  <span className={styles.totalValue}>
                    ${formatMoney(createdOrder.total)}
                  </span>
                </div>
              </div>

              {Array.isArray(createdOrder.items) && createdOrder.items.length > 0 && (
                <div className={styles.items}>
                  <div className={styles.itemsHeader}>
                    <span>Book</span>
                    <span>Unit price</span>
                    <span>Qty</span>
                    <span>Line total</span>
                  </div>

                  {createdOrder.items.map((item) => (
                    <div
                      key={`${createdOrder.id}-${item.isbn}`}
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
                      <span className={styles.itemCell}>
                        <span className={styles.mobileLabel}>Qty: </span>
                        {item.quantity}
                      </span>
                      <span className={`${styles.itemCell} ${styles.lineTotal}`}>
                        <span className={styles.mobileLabel}>Subtotal: </span>$
                        {formatMoney(item.line_total)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.confirmActions}>
              <Link className={styles.primaryBtn} to="/orders">
                View order history
              </Link>
              <Link className={styles.secondaryBtn} to="/search">
                Continue shopping
              </Link>
            </div>
          </div>
        )}

        {!createdOrder && loading && (
          <p className={styles.status}>Loading cart...</p>
        )}

        {!createdOrder && !loading && cartItems.length === 0 && !error && (
          <div className={styles.empty}>
            <p className={styles.status}>Your cart is empty.</p>
            <Link className={styles.secondaryBtn} to="/search">
              Browse books
            </Link>
          </div>
        )}

        {!createdOrder && !loading && overStock.length > 0 && (
          <p className={styles.error}>
            Not enough stock for: {overStock.map((item) => item.title).join(', ')}.{' '}
            <Link to="/cart">Update your cart</Link> to continue.
          </p>
        )}

        {!createdOrder && !loading && cartItems.length > 0 && (
          <div className={styles.layout}>
            <form className={styles.card} onSubmit={handleSubmit}>
              <h2 className={styles.sectionTitle}>Payment details</h2>

              <div className={styles.fields}>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="card_number">
                    Card number
                  </label>
                  <input
                    id="card_number"
                    name="card_number"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    className={styles.input}
                    placeholder="1234 5678 9012 3456"
                    value={cardNumber}
                    onChange={handleCardChange}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label} htmlFor="expiry">
                    Expiry date (MM/YY)
                  </label>
                  <input
                    id="expiry"
                    name="expiry"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    maxLength={5}
                    className={styles.input}
                    placeholder="MM/YY"
                    value={expiry}
                    onChange={handleExpiryChange}
                    disabled={submitting}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className={`${styles.primaryBtn} ${styles.submitBtn}`}
                disabled={submitting || overStock.length > 0}
              >
                {submitting
                  ? 'Placing order...'
                  : `Place order ($${formatMoney(cartTotal)})`}
              </button>
            </form>

            <section className={`${styles.card} ${styles.summaryCard}`}>
              <h2 className={styles.sectionTitle}>Order summary</h2>

              <ul className={styles.summaryList}>
                {cartItems.map((item) => {
                  const unitPrice = Number(item.unit_price ?? item.price) || 0
                  const qty = Number(item.quantity) || 0

                  return (
                    <li key={item.isbn} className={styles.summaryItem}>
                      <div className={styles.summaryInfo}>
                        <span className={styles.bookTitle}>{item.title}</span>
                        <span className={styles.summaryMeta}>
                          Qty {qty} x ${formatMoney(unitPrice)}
                        </span>
                      </div>
                      <span className={styles.summaryAmount}>
                        ${formatMoney(unitPrice * qty)}
                      </span>
                    </li>
                  )
                })}
              </ul>

              <div className={styles.summaryTotal}>
                <span className={styles.totalLabel}>Total</span>
                <span className={styles.totalValue}>
                  ${formatMoney(cartTotal)}
                </span>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
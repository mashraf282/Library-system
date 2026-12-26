import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams, Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import NavBar from '../components/NavBar'
import ErrorPage from './Error'
import { API_ROOT, getErrorMessage, getRequestError, readResponse } from '../api'
import styles from './Profile.module.css'

function initials(profile) {
  const letters = `${profile.first_name?.[0] || ''}${profile.last_name?.[0] || ''}`
  return (letters || profile.username?.[0] || '?').toUpperCase()
}

function formatShortDate(value) {
  return new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

function toFormValues(data) {
  return {
    username: data.username || '',
    email: data.email || '',
    first_name: data.first_name || '',
    last_name: data.last_name || '',
    phone: data.phone || '',
    shipping_address: data.shipping_address || '',
    password: '',
    confirm_password: '',
  }
}

export default function Profile() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { token, user, userLoading, userError, clearToken } = useAuth()

  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(toFormValues({}))
  const [loading, setLoading] = useState(true)
  const [accessDenied, setAccessDenied] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [orderSummary, setOrderSummary] = useState(null)
  const [orderSummaryError, setOrderSummaryError] = useState('')

  useEffect(() => {
    document.title = accessDenied ? 'Bookstore - Access Denied' : 'Bookstore - Profile'
  }, [accessDenied])

  useEffect(() => {
    if (!token) {
      return
    }
    if (userLoading) return
    if (!user) return

    async function loadProfile() {
      setLoading(true)
      setAccessDenied(false)
      setError('')
      setSuccess('')
      setIsEditing(false)
      setConfirmDelete(false)
      setProfile(null)

      try {
        if (id !== undefined) {
          const requestedId = Number(id)
          if (
            id.trim() === '' ||
            !Number.isInteger(requestedId) ||
            requestedId !== user.id
          ) {
            setAccessDenied(true)
            return
          }
        }

        const targetId = id !== undefined ? Number(id) : user.id
        const response = await fetch(`${API_ROOT}/users/${targetId}`, {
          headers: {
            Authorization: `Token ${token}`,
          },
        })

        if (response.status === 401) {
          clearToken()
          navigate('/login', { replace: true })
          return
        }

        if (response.status === 403) {
          setAccessDenied(true)
          return
        }

        const data = await readResponse(response)

        if (!response.ok) {
          setError(getErrorMessage(data, 'Failed to load profile.'))
          return
        }

        setProfile(data)
        setForm(toFormValues(data))
      } catch (loadError) {
        setError(getRequestError(loadError))
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [id, token, user, userLoading, userError, clearToken, navigate])

  useEffect(() => {
    if (!token || !user || user.is_staff) return
    let cancelled = false
    async function loadOrderSummary() {
      setOrderSummaryError('')
      try {
        const response = await fetch(`${API_ROOT}/user_orders?page_size=1`, {
          headers: { Authorization: `Token ${token}` },
        })
        const data = await readResponse(response)
        if (!response.ok) throw new Error(getErrorMessage(data, 'Could not load your orders.'))
        if (!cancelled) setOrderSummary({ count: data.count, latest: data.results?.[0] || null })
      } catch (summaryError) {
        if (!cancelled) setOrderSummaryError(getRequestError(summaryError, 'Could not load your orders.'))
      }
    }
    loadOrderSummary()
    return () => { cancelled = true }
  }, [token, user])

  if (!token) {
    return <Navigate to="/login" replace />
  }

  if (accessDenied) {
    return (
      <ErrorPage
        code={403}
        title="Access denied"
        message="You do not have permission to view this profile."
      />
    )
  }

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function handleEdit() {
    setError('')
    setSuccess('')
    setConfirmDelete(false)
    setForm(toFormValues(profile))
    setIsEditing(true)
  }

  function handleCancel() {
    setError('')
    setForm(toFormValues(profile))
    setIsEditing(false)
  }

  async function handleSave(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (form.password && form.password !== form.confirm_password) {
      setError('Passwords do not match.')
      return
    }

    setSaving(true)

    const payload = {
      username: form.username.trim(),
      email: form.email.trim(),
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      phone: form.phone.trim(),
      shipping_address: form.shipping_address.trim(),
    }

    if (form.password) {
      payload.password = form.password
    }

    try {
      const response = await fetch(`${API_ROOT}/users/${profile.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify(payload),
      })

      if (response.status === 401) {
        clearToken()
        navigate('/login', { replace: true })
        return
      }

      if (response.status === 403) {
        setAccessDenied(true)
        return
      }

      const data = await readResponse(response)

      if (!response.ok) {
        setError(getErrorMessage(data || {}, 'Failed to update profile.'))
        return
      }

      const updated = data ? { ...profile, ...data } : { ...profile, ...payload }
      delete updated.password
      setProfile(updated)
      setForm(toFormValues(updated))
      setIsEditing(false)
      setSuccess('Profile updated.')
    } catch (saveError) {
      setError(getRequestError(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteAccount() {
    setError('')
    setSuccess('')
    setDeleting(true)

    try {
      const response = await fetch(`${API_ROOT}/users/${profile.id}`, {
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

      if (response.status === 403) {
        setAccessDenied(true)
        return
      }

      if (!response.ok) {
        const data = await readResponse(response)
        setError(getErrorMessage(data, 'Failed to delete account.'))
        return
      }

      clearToken()
      navigate('/', { replace: true })
    } catch (deleteError) {
      setError(getRequestError(deleteError))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className={styles.page}>
      <NavBar />

      <main className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.title}>Profile</h1>
        </div>

        {(error || (!userLoading && userError)) && (
          <p className={styles.error}>{error || userError}</p>
        )}
        {success && <p className={styles.success}>{success}</p>}

        {(userLoading || (loading && user)) && <p className={styles.status}>Loading profile...</p>}

        {!loading && profile && !isEditing && (
          <div className={styles.stack}>
            <section className={`${styles.card} ${styles.identityCard}`}>
              <div className={styles.avatar} aria-hidden="true">{initials(profile)}</div>
              <div className={styles.identity}>
                <h2 className={styles.name}>
                  {[profile.first_name, profile.last_name].filter(Boolean).join(' ') || profile.username}
                </h2>
                <p className={styles.handle}>
                  @{profile.username}
                  <span className={styles.roleBadge}>{profile.is_staff ? 'Staff' : 'Customer'}</span>
                </p>
                {profile.date_joined && (
                  <p className={styles.memberSince}>
                    Member since {new Date(profile.date_joined).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                  </p>
                )}
              </div>
              <button type="button" className={styles.primaryBtn} onClick={handleEdit} disabled={deleting}>
                Edit profile
              </button>
            </section>

            <section className={styles.card}>
              <div className={styles.row}>
                <div className={styles.section}>
                  <h3 className={styles.sectionTitle}>Contact</h3>
                  <dl className={styles.details}>
                    <div className={styles.field}>
                      <dt className={styles.label}>Email</dt>
                      <dd className={styles.value}>{profile.email || '—'}</dd>
                    </div>
                    <div className={styles.field}>
                      <dt className={styles.label}>Phone</dt>
                      <dd className={styles.value}>{profile.phone || '—'}</dd>
                    </div>
                  </dl>
                </div>
                <div className={styles.section}>
                  <h3 className={styles.sectionTitle}>Shipping</h3>
                  <dl className={styles.details}>
                    <div className={styles.field}>
                      <dt className={styles.label}>Address</dt>
                      <dd className={styles.value}>{profile.shipping_address || '—'}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </section>

            {!profile.is_staff && (
              <section className={`${styles.card} ${styles.summaryCard}`}>
                <div>
                  <h3 className={styles.sectionTitle}>Orders</h3>
                  {orderSummaryError && <p className={styles.summaryText}>{orderSummaryError}</p>}
                  {!orderSummaryError && !orderSummary && <p className={styles.summaryText}>Loading orders...</p>}
                  {orderSummary && orderSummary.count === 0 && (
                    <p className={styles.summaryText}>You haven't placed any orders yet.</p>
                  )}
                  {orderSummary && orderSummary.count > 0 && (
                    <p className={styles.summaryText}>
                      <strong>{orderSummary.count === 1 ? '1 order' : `${orderSummary.count} orders`}</strong>
                      {orderSummary.latest && (
                        <> · last on {formatShortDate(orderSummary.latest.order_date)},
                          ${Number(orderSummary.latest.total).toFixed(2)}</>
                      )}
                    </p>
                  )}
                </div>
                {orderSummary?.count === 0
                  ? <Link className={styles.secondaryBtn} to="/search">Browse books</Link>
                  : <Link className={styles.secondaryBtn} to="/orders">View all orders</Link>}
              </section>
            )}

            <section className={`${styles.card} ${styles.dangerCard}`}>
              {!confirmDelete ? (
                <div className={styles.summaryCard}>
                  <div>
                    <h3 className={styles.dangerTitle}>Delete account</h3>
                    <p className={styles.summaryText}>You will be logged out and won't be able to sign in again.</p>
                  </div>
                  <button
                    type="button"
                    className={styles.dangerBtn}
                    onClick={() => {
                      setError('')
                      setSuccess('')
                      setConfirmDelete(true)
                    }}
                  >
                    Delete account
                  </button>
                </div>
              ) : (
                <div className={styles.confirmBox}>
                  <p className={styles.confirmText}>
                    Are you sure? This will permanently delete your account.
                  </p>
                  <div className={styles.confirmActions}>
                    <button
                      type="button"
                      className={styles.dangerSolidBtn}
                      onClick={handleDeleteAccount}
                      disabled={deleting}
                    >
                      {deleting ? 'Deleting...' : 'Confirm delete'}
                    </button>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleting}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {!loading && profile && isEditing && (
          <form className={styles.card} onSubmit={handleSave}>
            <div className={styles.details}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="username">
                  Username
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  className={styles.input}
                  value={form.username}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />
              </div>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="first_name">
                    First name
                  </label>
                  <input
                    id="first_name"
                    name="first_name"
                    type="text"
                    className={styles.input}
                    value={form.first_name}
                    onChange={handleChange}
                    disabled={saving}
                    required
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="last_name">
                    Last name
                  </label>
                  <input
                    id="last_name"
                    name="last_name"
                    type="text"
                    className={styles.input}
                    value={form.last_name}
                    onChange={handleChange}
                    disabled={saving}
                    required
                  />
                </div>
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className={styles.input}
                  value={form.email}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="phone">
                  Phone
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  className={styles.input}
                  value={form.phone}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="shipping_address">
                  Shipping address
                </label>
                <textarea
                  id="shipping_address"
                  name="shipping_address"
                  rows="3"
                  className={`${styles.input} ${styles.textarea}`}
                  value={form.shipping_address}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="password">
                    New password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    className={styles.input}
                    placeholder="Leave blank to keep current"
                    value={form.password}
                    onChange={handleChange}
                    disabled={saving}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="confirm_password">
                    Confirm new password
                  </label>
                  <input
                    id="confirm_password"
                    name="confirm_password"
                    type="password"
                    className={styles.input}
                    placeholder="Repeat new password"
                    value={form.confirm_password}
                    onChange={handleChange}
                    disabled={saving}
                    required={Boolean(form.password)}
                  />
                </div>
              </div>
            </div>

            <div className={styles.actions}>
              <button
                type="submit"
                className={styles.primaryBtn}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  )
}
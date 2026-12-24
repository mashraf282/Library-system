import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams, Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import NavBar from '../components/NavBar'
import Error from './Error'
import styles from './Profile.module.css'

function getErrorMessage(data, fallback) {
  const [, messages] = Object.entries(data)[0] || []
  const firstMessage = Array.isArray(messages) ? messages[0] : messages

  if (!firstMessage) {
    return fallback
  }
  return firstMessage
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
  const { token, clearToken } = useAuth()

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

  useEffect(() => {
    document.title = accessDenied ? 'Bookstore - Access Denied' : 'Bookstore - Profile'
  }, [accessDenied])

  useEffect(() => {
    if (!token) {
      return
    }

    async function loadProfile() {
      setLoading(true)
      setAccessDenied(false)
      setError('')
      setSuccess('')
      setIsEditing(false)
      setConfirmDelete(false)
      setProfile(null)

      try {
        const meResponse = await fetch('http://127.0.0.1:8000/api/users/me', {
          headers: {
            Authorization: `Token ${token}`,
          },
        })

        if (meResponse.status === 401) {
          clearToken()
          navigate('/login', { replace: true })
          return
        }

        const meData = await meResponse.json().catch(() => ({}))

        if (!meResponse.ok) {
          setError(getErrorMessage(meData, 'Failed to load profile.'))
          return
        }

        if (id !== undefined) {
          const requestedId = Number(id)
          if (
            id.trim() === '' ||
            !Number.isInteger(requestedId) ||
            requestedId !== meData.id
          ) {
            setAccessDenied(true)
            return
          }
        }

        const targetId = id !== undefined ? Number(id) : meData.id
        const response = await fetch(`http://127.0.0.1:8000/api/users/${targetId}`, {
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

        const data = await response.json().catch(() => ({}))

        if (!response.ok) {
          setError(getErrorMessage(data, 'Failed to load profile.'))
          return
        }

        setProfile(data)
        setForm(toFormValues(data))
      } catch {
        setError('Could not connect to the server.')
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [id, token, clearToken, navigate])

  if (!token) {
    return <Navigate to="/login" replace />
  }

  if (accessDenied) {
    return (
      <Error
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
      const response = await fetch(`http://127.0.0.1:8000/api/users/${profile.id}`, {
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

      const data = await response.json().catch(() => null)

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
    } catch {
      setError('Could not connect to the server.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteAccount() {
    setError('')
    setSuccess('')
    setDeleting(true)

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/users/${profile.id}`, {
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
        const data = await response.json().catch(() => ({}))
        setError(getErrorMessage(data, 'Failed to delete account.'))
        return
      }

      clearToken()
      navigate('/', { replace: true })
    } catch {
      setError('Could not connect to the server.')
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
          {!loading && profile && !isEditing && (
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleEdit}
              disabled={deleting}
            >
              Edit profile
            </button>
          )}
        </div>

        {error && <p className={styles.error}>{error}</p>}
        {success && <p className={styles.success}>{success}</p>}

        {loading && <p className={styles.status}>Loading profile...</p>}

        {!loading && profile && !isEditing && (
          <>
            <div className={styles.card}>
              <dl className={styles.details}>
                <div className={styles.field}>
                  <dt className={styles.label}>Username</dt>
                  <dd className={styles.value}>{profile.username || '—'}</dd>
                </div>

                <div className={styles.row}>
                  <div className={styles.field}>
                    <dt className={styles.label}>First name</dt>
                    <dd className={styles.value}>{profile.first_name || '—'}</dd>
                  </div>
                  <div className={styles.field}>
                    <dt className={styles.label}>Last name</dt>
                    <dd className={styles.value}>{profile.last_name || '—'}</dd>
                  </div>
                </div>

                <div className={styles.field}>
                  <dt className={styles.label}>Email</dt>
                  <dd className={styles.value}>{profile.email || '—'}</dd>
                </div>

                <div className={styles.field}>
                  <dt className={styles.label}>Phone</dt>
                  <dd className={styles.value}>{profile.phone || '—'}</dd>
                </div>

                <div className={styles.field}>
                  <dt className={styles.label}>Shipping address</dt>
                  <dd className={styles.value}>
                    {profile.shipping_address || '—'}
                  </dd>
                </div>

                <div className={styles.row}>
                  <div className={styles.field}>
                    <dt className={styles.label}>Role</dt>
                    <dd className={styles.value}>
                      {profile.is_staff ? 'Staff' : 'Customer'}
                    </dd>
                  </div>
                  <div className={styles.field}>
                    <dt className={styles.label}>Status</dt>
                    <dd className={styles.value}>
                      {profile.is_active ? 'Active' : 'Inactive'}
                    </dd>
                  </div>
                </div>

                <div className={styles.field}>
                  <dt className={styles.label}>Member since</dt>
                  <dd className={styles.value}>
                    {profile.date_joined
                      ? new Date(profile.date_joined).toLocaleDateString()
                      : '—'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className={styles.dangerSection}>
                {!confirmDelete ? (
                  <div className={styles.bottomActions}>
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
                    <Link className={styles.secondaryBtn} to="/orders">
                      Order history
                    </Link>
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
              </div>
          </>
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
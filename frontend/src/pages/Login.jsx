import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import NavBar from '../components/NavBar'
import AuthField from '../components/AuthField'
import { API_ROOT, getErrorMessage, getRequestError, readResponse } from '../api'
import styles from './Login.module.css'

export default function Login() {
  const navigate = useNavigate()
  const { saveToken } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [usernameError, setUsernameError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Bookstore - Login'
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()

    setUsernameError('')
    setPasswordError('')
    setServerError('')

    const usernameValue = username.trim()
    const passwordValue = password
    let hasError = false

    if (usernameValue === '') {
      setUsernameError('Username field cannot be empty.')
      hasError = true
    }

    if (passwordValue === '') {
      setPasswordError('Password field cannot be empty.')
      hasError = true
    }

    if (hasError) {
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch(`${API_ROOT}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: usernameValue,
          password: passwordValue,
        }),
      })

      const data = await readResponse(response)

      if (!response.ok) {
        setServerError(getErrorMessage(data, 'Login failed.'))
        return
      }

      if (!data.token) {
        setServerError('No token returned by the server.')
        return
      }

      saveToken(data.token)
      navigate('/')
    } catch (loginError) {
      setServerError(getRequestError(loginError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={styles.page}>
      <NavBar />
      <main className={styles.main}>
        <form id="loginForm" className={styles.card} onSubmit={handleSubmit} noValidate>
          <header className={styles.cardHeader}>
            <h1 className={styles.heading}>Welcome back</h1>
            <p className={styles.subheading}>Log in to manage your cart and orders.</p>
          </header>

          <AuthField id="username" label="Username" type="text" autoComplete="username"
            value={username} error={usernameError}
            onChange={(event) => setUsername(event.target.value)} />
          <AuthField id="password" label="Password" type="password" autoComplete="current-password"
            value={password} error={passwordError}
            onChange={(event) => setPassword(event.target.value)} />

          {serverError && <p className={styles.serverError} id="errorMessage" role="alert">{serverError}</p>}

          <button className={styles.button} type="submit" disabled={submitting}>
            {submitting ? 'Logging in...' : 'Log in'}
          </button>

          <p className={styles.switch}>
            Don&apos;t have an account? <Link className={styles.link} to="/register">Sign up</Link>
          </p>
        </form>
      </main>
    </div>
  )
}

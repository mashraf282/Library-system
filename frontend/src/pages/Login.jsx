import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import NavBar from '../components/NavBar'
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
    }
  }

  return (
    <div className={styles.page}>
      <NavBar />
      <form id="loginForm" className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.card}>
        <label className={styles.label} htmlFor="username">Username:</label>
        <input
          className={styles.input}
          type="text"
          id="username"
          name="username"
          placeholder="Mohamed123"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        {usernameError && (
          <small className={styles.errorText} id="usernameError">{usernameError}</small>
        )}

        <label className={styles.label} htmlFor="password">Password:</label>
        <input
          className={styles.input}
          type="password"
          id="password"
          name="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {passwordError && (
          <small className={styles.errorText} id="passwordError">{passwordError}</small>
        )}

        {serverError && (
          <p className={styles.serverError} id="errorMessage">{serverError}</p>
        )}

        <button className={styles.button} type="submit">Submit</button>

        <Link className={styles.link} to="/register">
          Don&apos;t have an account? Click here to register
        </Link>
        </div>
      </form>
    </div>
  )
}

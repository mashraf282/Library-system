import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

export default function Register() {
  const [searchParams] = useSearchParams()
  const serverMessage = searchParams.get('error')

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [usernameError, setUsernameError] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [confirmPasswordError, setConfirmPasswordError] = useState('')

  useEffect(() => {
    document.title = 'Registration Form'
  }, [])

  function handleSubmit(event) {
    event.preventDefault()

    setUsernameError('')
    setEmailError('')
    setPasswordError('')
    setConfirmPasswordError('')

    const userValue = username.trim()
    const emailValue = email.trim()
    const passwordValue = password.trim()
    const confirmValue = confirmPassword.trim()
    let hasError = false

    if (userValue === '') {
      setUsernameError('Username field cannot be empty.')
      hasError = true
    }

    if (emailValue === '') {
      setEmailError('Email field cannot be empty.')
      hasError = true
    } else if (!emailValue.includes('@') || emailValue.at(-1) === '@') {
      setEmailError('Please enter a valid email address.')
      hasError = true
    }

    if (passwordValue === '') {
      setPasswordError('Password field cannot be empty.')
      hasError = true
    }

    if (confirmValue === '') {
      setConfirmPasswordError('Confirm Password field cannot be empty.')
      hasError = true
    } else if (passwordValue !== confirmValue) {
      setConfirmPasswordError('Password and Confirm password must be the same.')
      hasError = true
    }

    if (hasError) {
      return
    }
  }

  return (
    <form id="regForm" onSubmit={handleSubmit}>
      <div className="card">
        <label htmlFor="username">Username:</label>
        <input
          type="text"
          id="username"
          name="username"
          placeholder="Mohamed123"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        {usernameError && <small id="usernameError">{usernameError}</small>}

        <label htmlFor="email">Email:</label>
        <input
          type="text"
          id="email"
          name="email"
          placeholder="test@gmail.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        {emailError && <small id="emailError">{emailError}</small>}

        <label htmlFor="password">Password:</label>
        <input
          type="password"
          id="password"
          name="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {passwordError && <small id="passwordError">{passwordError}</small>}

        <label htmlFor="confirmPassword">Confirm Password:</label>
        <input
          type="password"
          id="confirmPassword"
          name="confirmPassword"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
        {confirmPasswordError && (
          <small id="confirmPasswordError">{confirmPasswordError}</small>
        )}

        {serverMessage && <p id="serverMessage">{serverMessage}</p>}

        <button type="submit">Submit</button>

        <Link to="/">Already have an account? Log in here</Link>
      </div>
    </form>
  )
}

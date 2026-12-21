import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

export default function Login() {
  const [searchParams] = useSearchParams()
  const serverError = searchParams.get('error')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')

  useEffect(() => {
    document.title = 'Login Form'
  }, [])

  function handleSubmit(event) {
    event.preventDefault()

    setEmailError('')
    setPasswordError('')

    const emailValue = email.trim()
    const passwordValue = password.trim()
    let hasError = false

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

    if (hasError) {
      return
    }
  }

  return (
    <form id="loginForm" onSubmit={handleSubmit}>
      <div className="card">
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

        {serverError && <p id="errorMessage">{serverError}</p>}

        <button type="submit">Submit</button>

        <Link to="/register">Don&apos;t have an account? Click here to register</Link>
      </div>
    </form>
  )
}

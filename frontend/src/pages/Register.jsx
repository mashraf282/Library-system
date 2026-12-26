import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styles from './Login.module.css'
import { useAuth } from '../AuthContext'
import NavBar from '../components/NavBar'
import AuthField from '../components/AuthField'
import { API_ROOT, getErrorMessage, getRequestError, readResponse } from '../api'

export default function Register() {
  const navigate = useNavigate()
  const { saveToken } = useAuth()

  const [username, setUsername] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [shippingAddress, setShippingAddress] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')

  const [usernameError, setUsernameError] = useState('')
  const [firstNameError, setFirstNameError] = useState('')
  const [lastNameError, setLastNameError] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [confirmPasswordError, setConfirmPasswordError] = useState('')
  const [shippingAddressError, setShippingAddressError] = useState('')
  const [phoneNumberError, setPhoneNumberError] = useState('')
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Bookstore - Register'
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()

    setUsernameError('')
    setFirstNameError('')
    setLastNameError('')
    setEmailError('')
    setPasswordError('')
    setConfirmPasswordError('')
    setShippingAddressError('')
    setPhoneNumberError('')
    setServerError('')

    const usernameValue = username.trim()
    const firstValue = firstName.trim()
    const lastValue = lastName.trim()
    const emailValue = email.trim()
    const passwordValue = password
    const confirmValue = confirmPassword
    const addressValue = shippingAddress.trim()
    const phoneValue = phoneNumber.trim()
    let hasError = false

    if (usernameValue === '') {
      setUsernameError('Username field cannot be empty.')
      hasError = true
    }

    if (firstValue === '') {
      setFirstNameError('First name field cannot be empty.')
      hasError = true
    }

    if (lastValue === '') {
      setLastNameError('Last name field cannot be empty.')
      hasError = true
    }

    const emailAtIndex = emailValue.indexOf('@')
    const emailDomain = emailAtIndex !== -1 ? emailValue.slice(emailAtIndex + 1) : ''
    const dotAfterAt = emailDomain.indexOf('.')

    if (emailValue === '') {
      setEmailError('Email field cannot be empty.')
      hasError = true
    } else if (
      emailAtIndex <= 0 ||
      emailDomain.includes('@') ||
      dotAfterAt <= 0 ||
      emailDomain.endsWith('.') ||
      emailValue.includes(' ')
    ) {
      setEmailError('Please enter a valid email address.')
      hasError = true
    }

    if (passwordValue === '') {
      setPasswordError('Password field cannot be empty.')
      hasError = true
    } else if (passwordValue.length < 8) {
      setPasswordError('Password must be at least 8 characters long.')
      hasError = true
    }

    if (confirmValue === '') {
      setConfirmPasswordError('Confirm Password field cannot be empty.')
      hasError = true
    } else if (passwordValue !== confirmValue) {
      setConfirmPasswordError('Password and Confirm password must be the same.')
      hasError = true
    }

    if (addressValue === '') {
      setShippingAddressError('Shipping address field cannot be empty.')
      hasError = true
    }

    if (phoneValue === '') {
      setPhoneNumberError('Phone number field cannot be empty.')
      hasError = true
    } else if (!/^\+?\d{7,15}$/.test(phoneValue)) {
      setPhoneNumberError('Enter 7 to 15 digits, optionally starting with +.')
      hasError = true
    }

    if (hasError) {
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch(`${API_ROOT}/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: usernameValue,
          password: passwordValue,
          email: emailValue,
          first_name: firstValue,
          last_name: lastValue,
          phone: phoneValue,
          shipping_address: addressValue,
        }),
      })

      const data = await readResponse(response)

      if (!response.ok) {
        const fieldSetters = {
          username: setUsernameError,
          first_name: setFirstNameError,
          last_name: setLastNameError,
          email: setEmailError,
          password: setPasswordError,
          shipping_address: setShippingAddressError,
          phone: setPhoneNumberError,
        }
        const leftover = {}
        for (const [field, messages] of Object.entries(data || {})) {
          if (fieldSetters[field]) fieldSetters[field]([messages].flat().join(' '))
          else leftover[field] = messages
        }
        if (Object.keys(leftover).length > 0 || !data || Object.keys(data).length === 0) {
          setServerError(getErrorMessage(leftover, 'Registration failed.'))
        }
        return
      }

      if (!data.token) {
        setServerError('No token returned by the server.')
        return
      }

      saveToken(data.token)

      navigate('/')
    } catch (registrationError) {
      setServerError(getRequestError(registrationError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={styles.page}>
      <NavBar />
      <main className={styles.main}>
        <form id="regForm" className={`${styles.card} ${styles.wideCard}`} onSubmit={handleSubmit} noValidate>
          <header className={styles.cardHeader}>
            <h1 className={styles.heading}>Create your account</h1>
            <p className={styles.subheading}>Sign up to buy books and track your orders.</p>
          </header>

          <h2 className={styles.section}>Account</h2>
          <AuthField id="username" label="Username" type="text" autoComplete="username"
            value={username} error={usernameError}
            onChange={(event) => setUsername(event.target.value)} />
          <AuthField id="email" label="Email address" type="email" autoComplete="email"
            placeholder="you@example.com" value={email} error={emailError}
            onChange={(event) => setEmail(event.target.value)} />
          <div className={styles.row}>
            <AuthField id="password" label="Password" type="password" autoComplete="new-password"
              value={password} error={passwordError} hint="At least 8 characters."
              onChange={(event) => setPassword(event.target.value)} />
            <AuthField id="confirmPassword" label="Confirm password" type="password" autoComplete="new-password"
              value={confirmPassword} error={confirmPasswordError}
              onChange={(event) => setConfirmPassword(event.target.value)} />
          </div>

          <h2 className={styles.section}>Contact</h2>
          <div className={styles.row}>
            <AuthField id="firstName" label="First name" type="text" autoComplete="given-name"
              value={firstName} error={firstNameError}
              onChange={(event) => setFirstName(event.target.value)} />
            <AuthField id="lastName" label="Last name" type="text" autoComplete="family-name"
              value={lastName} error={lastNameError}
              onChange={(event) => setLastName(event.target.value)} />
          </div>
          <AuthField id="phoneNumber" label="Phone number" type="tel" autoComplete="tel"
            placeholder="01012345678" value={phoneNumber} error={phoneNumberError}
            onChange={(event) => setPhoneNumber(event.target.value)} />
          <AuthField id="shippingAddress" label="Shipping address" type="text" autoComplete="street-address"
            value={shippingAddress} error={shippingAddressError}
            onChange={(event) => setShippingAddress(event.target.value)} />

          {serverError && <p className={styles.serverError} id="serverError" role="alert">{serverError}</p>}

          <button className={styles.button} type="submit" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </button>

          <p className={styles.switch}>
            Already have an account? <Link className={styles.link} to="/login">Log in</Link>
          </p>
        </form>
      </main>
    </div>
  )
}

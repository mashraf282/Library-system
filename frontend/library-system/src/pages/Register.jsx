import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styles from './Login.module.css'
import { useAuth } from '../AuthContext'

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
    const passwordValue = password.trim()
    const confirmValue = confirmPassword.trim()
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

    const lowerPassword = passwordValue.toLowerCase()
    const lowerUsername = usernameValue.toLowerCase()
    const lowerFirst = firstValue.toLowerCase()
    const lowerLast = lastValue.toLowerCase()
    const lowerEmail = emailValue.toLowerCase()
    const emailPrefix = emailAtIndex > 0 ? lowerEmail.slice(0, emailAtIndex) : ''

    const matchesIdentity =
      (lowerUsername !== '' && lowerPassword === lowerUsername) ||
      (lowerFirst !== '' && lowerPassword === lowerFirst) ||
      (lowerLast !== '' && lowerPassword === lowerLast) ||
      (lowerFirst !== '' &&
        lowerLast !== '' &&
        (lowerPassword === `${lowerFirst} ${lowerLast}` ||
          lowerPassword === `${lowerFirst}${lowerLast}`)) ||
      (lowerEmail !== '' && lowerPassword === lowerEmail) ||
      (emailPrefix !== '' && lowerPassword === emailPrefix)

    if (passwordValue === '') {
      setPasswordError('Password field cannot be empty.')
      hasError = true
    } else if (passwordValue.length <= 8) {
      setPasswordError('Password must be longer than 8 characters.')
      hasError = true
    } else if (!/[a-zA-Z]/.test(passwordValue) || !/\d/.test(passwordValue)) {
      setPasswordError('Password must contain both letters and numbers.')
      hasError = true
    } else if (matchesIdentity) {
      setPasswordError('Password cannot be the same as your name, username, or email.')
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
    } else if (!/^\d+$/.test(phoneValue)) {
      setPhoneNumberError('Phone number must contain only digits.')
      hasError = true
    }

    if (hasError) {
      return
    }

    try {
      const response = await fetch('http://127.0.0.1:8000/api/auth/signup', {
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

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        const [field, messages] = Object.entries(data)[0] || []
        const firstMessage = Array.isArray(messages) ? messages[0] : messages

        if (!firstMessage) {
          setServerError('Registration failed.')
        } else {
          setServerError(firstMessage)
        }
        return
      }

      if (!data.token) {
        setServerError('No token returned by the server.')
        return
      }

      saveToken(data.token)

      navigate('/')
    } catch {
      setServerError('Could not connect to the server.')
    }
  }

  return (
    <form id="regForm" className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.card}>
        <label className={styles.label} htmlFor="username">Username:</label>
        {usernameError && (
          <small className={styles.errorText} id="usernameError">{usernameError}</small>
        )}
        <input
          className={styles.input}
          type="text"
          id="username"
          name="username"
          placeholder="Mohamed123"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />

        <label className={styles.label} htmlFor="firstName">First Name:</label>
        {firstNameError && (
          <small className={styles.errorText} id="firstNameError">{firstNameError}</small>
        )}
        <input
          className={styles.input}
          type="text"
          id="firstName"
          name="firstName"
          placeholder="Mohamed"
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
        />

        <label className={styles.label} htmlFor="lastName">Last Name:</label>
        {lastNameError && (
          <small className={styles.errorText} id="lastNameError">{lastNameError}</small>
        )}
        <input
          className={styles.input}
          type="text"
          id="lastName"
          name="lastName"
          placeholder="Ashraf"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
        />

        <label className={styles.label} htmlFor="email">Email Address:</label>
        {emailError && (
          <small className={styles.errorText} id="emailError">{emailError}</small>
        )}
        <input
          className={styles.input}
          type="text"
          id="email"
          name="email"
          placeholder="mohamed@gmail.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <label className={styles.label} htmlFor="password">Password:</label>
        {passwordError && (
          <small className={styles.errorText} id="passwordError">{passwordError}</small>
        )}
        <input
          className={styles.input}
          type="password"
          id="password"
          name="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <label className={styles.label} htmlFor="confirmPassword">Confirm Password:</label>
        {confirmPasswordError && (
          <small className={styles.errorText} id="confirmPasswordError">
            {confirmPasswordError}
          </small>
        )}
        <input
          className={styles.input}
          type="password"
          id="confirmPassword"
          name="confirmPassword"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />

        <label className={styles.label} htmlFor="shippingAddress">Shipping Address:</label>
        {shippingAddressError && (
          <small className={styles.errorText} id="shippingAddressError">
            {shippingAddressError}
          </small>
        )}
        <input
          className={styles.input}
          type="text"
          id="shippingAddress"
          name="shippingAddress"
          value={shippingAddress}
          onChange={(event) => setShippingAddress(event.target.value)}
        />

        <label className={styles.label} htmlFor="phoneNumber">Phone Number:</label>
        {phoneNumberError && (
          <small className={styles.errorText} id="phoneNumberError">{phoneNumberError}</small>
        )}
        <input
          className={styles.input}
          type="tel"
          id="phoneNumber"
          name="phoneNumber"
          value={phoneNumber}
          onChange={(event) => setPhoneNumber(event.target.value)}
        />

        {serverError && (
          <p className={styles.serverError} id="serverError">{serverError}</p>
        )}

        <button className={styles.button} type="submit">Submit</button>

        <Link className={styles.link} to="/login">
          Already have an account? Log in here
        </Link>
      </div>
    </form>
  )
}

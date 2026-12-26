import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem('token') || '')

  function saveToken(newToken) {
    sessionStorage.setItem('token', newToken)
    setToken(newToken)
  }

  function clearToken() {
    sessionStorage.removeItem('token')
    setToken('')
  }

  return (
    <AuthContext.Provider value={{ token, saveToken, clearToken }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

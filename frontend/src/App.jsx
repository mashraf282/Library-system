import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import Landing from './pages/Landing'
import Cart from './pages/Cart'
import ProtectedRoute from './ProtectedRoute'
import ErrorPage from './pages/Error'
import Profile from './pages/Profile'
import OrderHistory from './pages/OrderHistory'
import Checkout from './pages/Checkout'
import { AuthProvider, useAuth } from './AuthContext'
import AdminRoute from './AdminRoute'
import SearchBooks from './pages/SearchBooks'
import BookDetails from './pages/BookDetails'
import AdminBooks from './pages/AdminBooks'
import ManageContributors from './pages/ManageContributors'
import PublisherOrders from './pages/PublisherOrders'
import AdminReports from './pages/AdminReports'

function GuestRoute({ children }) {
  const { token, userLoading } = useAuth()
  if (token && userLoading) {
    return <p role="status" style={{ padding: '2rem', color: 'var(--text)' }}>Loading account...</p>
  }
  return token ? <Navigate to="/" replace /> : children
}

export default function App() {
  return (
    <AuthProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="/search" element={<SearchBooks />} />
        <Route path="/books/:id" element={<BookDetails />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/:id"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <OrderHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cart"
          element={
            <ProtectedRoute>
              <Cart />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/books"
          element={<AdminRoute><AdminBooks /></AdminRoute>}
        />
        <Route
          path="/admin/contributors"
          element={<AdminRoute><ManageContributors /></AdminRoute>}
        />
        <Route
          path="/admin/book-orders"
          element={<AdminRoute><PublisherOrders /></AdminRoute>}
        />
        <Route
          path="/admin/orders"
          element={<AdminRoute><OrderHistory admin /></AdminRoute>}
        />
        <Route
          path="/admin/reports"
          element={<AdminRoute><AdminReports /></AdminRoute>}
        />
      <Route path="*" element={<ErrorPage />} />
      </Routes>
    </BrowserRouter>
    </AuthProvider>
  )
}

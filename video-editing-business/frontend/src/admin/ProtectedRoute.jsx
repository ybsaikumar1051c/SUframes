import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PageLoader } from '../components/ui/Spinner'

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, checking, token } = useAuth()
  const location = useLocation()
  if (checking || (token && !isAuthenticated && checking)) return <PageLoader />
  if (!isAuthenticated) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  return children
}

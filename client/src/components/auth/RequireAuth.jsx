import { Navigate, useLocation } from 'react-router-dom'
import { useCurrentUser } from '../../context/currentUser'

function RequireAuth({ children }) {
  const location = useLocation()
  const { status } = useCurrentUser()

  if (status === 'checking') {
    return <main className="p-8 text-muted">Checking your session...</main>
  }

  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return children
}

export default RequireAuth

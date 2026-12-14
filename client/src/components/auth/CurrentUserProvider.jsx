import { useCallback, useEffect, useMemo, useState } from 'react'
import { CurrentUserContext } from '../../context/currentUser'

// Asks the API who is signed in once per app load and shares the answer with
// every page, instead of each component calling /auth/me on its own.
function CurrentUserProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('checking')

  useEffect(() => {
    const controller = new AbortController()

    fetch('/api/v1/auth/me', { credentials: 'include', signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((currentUser) => {
        setUser(currentUser)
        setStatus(currentUser ? 'authenticated' : 'anonymous')
      })
      .catch((error) => {
        if (error.name === 'AbortError') return
        setUser(null)
        setStatus('anonymous')
      })

    return () => controller.abort()
  }, [])

  const signOut = useCallback(async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' })
    setUser(null)
    setStatus('anonymous')
  }, [])

  const value = useMemo(() => ({ user, status, setUser, signOut }), [user, status, signOut])

  return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>
}

export default CurrentUserProvider

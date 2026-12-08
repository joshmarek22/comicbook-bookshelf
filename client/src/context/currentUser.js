import { createContext, useContext } from 'react'

export const CurrentUserContext = createContext(null)

// { user, status: 'checking' | 'authenticated' | 'anonymous', setUser, signOut }
export function useCurrentUser() {
  const value = useContext(CurrentUserContext)
  if (!value) throw new Error('useCurrentUser must be used inside CurrentUserProvider')
  return value
}

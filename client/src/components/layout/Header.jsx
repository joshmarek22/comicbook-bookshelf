import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import Wordmark from './Wordmark'
import { useCurrentUser } from '../../context/currentUser'

function Header() {
  const navigate = useNavigate()
  const { user, signOut: endSession } = useCurrentUser()
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const profileInitial = user?.name?.trim()[0]?.toUpperCase() || '?'

  async function signOut() {
    await endSession()
    navigate('/login', { replace: true })
  }

  return (
    <header className="flex min-h-16 flex-wrap items-center gap-3 border-b-2 border-cyan px-5 py-3 md:gap-6 md:px-8">
      <Wordmark />
      <nav className="ml-auto flex gap-3 whitespace-nowrap text-[13px] font-bold md:gap-6 md:text-base">
        <NavLink className={({ isActive }) => isActive ? 'underline decoration-brand decoration-[3px] underline-offset-8' : 'no-underline'} to="/browse">Browse</NavLink>
        <NavLink className={({ isActive }) => isActive ? 'underline decoration-brand decoration-[3px] underline-offset-8' : 'no-underline'} to="/lists">Lists</NavLink>
      </nav>
      <div className="relative">
        <button
          className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-key bg-caption font-bold text-key"
          aria-expanded={isProfileOpen}
          aria-label="Open profile menu"
          type="button"
          onClick={() => setIsProfileOpen((open) => !open)}
        >
          {profileInitial}
        </button>
        {isProfileOpen && (
          <div className="absolute right-0 top-12 z-10 grid min-w-56 gap-3 rounded-card border border-line bg-surface p-4 shadow-panel">
            <div>
              <p className="m-0 font-bold">{user?.name || 'Profile'}</p>
              {user?.email && <p className="m-0 text-xs text-muted">{user.email}</p>}
            </div>
            <Link className="text-link underline underline-offset-4 hover:text-ink" to="/profile" onClick={() => setIsProfileOpen(false)}>Profile</Link>
            <button className="text-left text-link underline underline-offset-4 hover:text-ink" type="button" onClick={signOut}>Sign out</button>
          </div>
        )}
      </div>
    </header>
  )
}

export default Header

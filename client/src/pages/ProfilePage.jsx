import { useState } from 'react'
import Header from '../components/layout/Header'
import { useCurrentUser } from '../context/currentUser'
import { readJson } from '../utils/http'

const inputClasses = 'h-11 rounded-button border border-line bg-bg px-3 text-ink outline-offset-2 focus:outline-2 focus:outline-link'

function ProfilePage() {
  const { user, setUser } = useCurrentUser()
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function saveProfile(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') ?? '').trim()
    const email = String(formData.get('email') ?? '').trim()
    if (!name || !email) {
      setError('Name and email are required')
      return
    }

    setIsSaving(true)
    try {
      const response = await fetch(`/api/v1/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email }),
      })
      setUser(await readJson(response, 'Unable to save your profile'))
      setMessage('Profile saved.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[640px] px-5 py-8 md:px-8">
        <h1 className="mb-2 mt-0 text-title">Profile</h1>
        <p className="mb-8 text-sm text-muted">
          Member since {new Date(user.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })}
        </p>

        <form className="grid gap-5" onSubmit={saveProfile}>
          <label className="grid gap-2 text-sm" htmlFor="profile-name">
            Name
            <input className={inputClasses} defaultValue={user.name} id="profile-name" name="name" autoComplete="name" required />
          </label>
          <label className="grid gap-2 text-sm" htmlFor="profile-email">
            Email
            <input className={inputClasses} defaultValue={user.email} id="profile-email" name="email" type="email" autoComplete="email" required />
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <button
              className="h-11 px-4 font-bold rounded-button border-2 border-ink bg-brand text-on-brand shadow-press hover:bg-brand-hover active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
              disabled={isSaving}
              type="submit"
            >
              {isSaving ? 'Saving...' : 'Save profile'}
            </button>
            {message && <p className="m-0 text-sm" role="status">{message}</p>}
          </div>
          {error && <p className="m-0 text-sm" role="alert">{error}</p>}
        </form>
      </main>
    </>
  )
}

export default ProfilePage

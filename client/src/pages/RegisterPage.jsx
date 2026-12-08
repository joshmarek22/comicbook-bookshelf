import { useState } from 'react'
import { Link } from 'react-router-dom'
import Wordmark from '../components/layout/Wordmark'
import { readJson } from '../utils/http'

function RegisterPage() {
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submitRegistration(event) {
    event.preventDefault()
    setError('')

    const formData = new FormData(event.currentTarget)
    const password = formData.get('password')
    const confirmPassword = formData.get('confirmPassword')

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    if (String(password).length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: formData.get('name'),
          email: formData.get('email'),
          password,
          confirmPassword,
        }),
      })

      await readJson(response, 'Unable to create account')
      window.location.replace('/')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10">
      <section className="w-full max-w-[440px] rounded-card border border-line bg-surface p-6 sm:p-8">
        <Wordmark />
        <h1 className="mt-10 mb-2 text-title">Create an account</h1>
        <p className="mb-8 text-muted">Start building your comic book shelf.</p>

        <form className="grid gap-5" onSubmit={submitRegistration}>
          <label className="grid gap-2 text-sm" htmlFor="name">
            Name
            <input
              className="h-11 rounded-button border border-line bg-bg px-3 text-ink outline-offset-2 focus:outline-2 focus:outline-link"
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
            />
          </label>

          <label className="grid gap-2 text-sm" htmlFor="email">
            Email
            <input
              className="h-11 rounded-button border border-line bg-bg px-3 text-ink outline-offset-2 focus:outline-2 focus:outline-link"
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </label>

          <label className="grid gap-2 text-sm" htmlFor="password">
            Password
            <input
              className="h-11 rounded-button border border-line bg-bg px-3 text-ink outline-offset-2 focus:outline-2 focus:outline-link"
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength="8"
              required
            />
          </label>

          <label className="grid gap-2 text-sm" htmlFor="confirmPassword">
            Confirm password
            <input
              className="h-11 rounded-button border border-line bg-bg px-3 text-ink outline-offset-2 focus:outline-2 focus:outline-link"
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength="8"
              required
            />
          </label>

          {error && <p className="m-0 text-sm text-alert" role="alert">{error}</p>}
          <button
            className="h-11 font-bold rounded-button border-2 border-ink bg-brand text-on-brand shadow-press hover:bg-brand-hover active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-muted">
          Already have an account? <Link className="text-link underline underline-offset-4 hover:text-ink" to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  )
}

export default RegisterPage

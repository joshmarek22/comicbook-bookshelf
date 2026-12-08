import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Wordmark from '../components/layout/Wordmark'
import { readJson } from '../utils/http'

function LoginPage() {
  const location = useLocation()
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submitLogin(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const formData = new FormData(event.currentTarget)
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: formData.get('email'),
          password: formData.get('password'),
        }),
      })

      await readJson(response, 'Unable to sign in')
      window.location.replace(location.state?.from || '/')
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
        <h1 className="mt-10 mb-2 text-title">Welcome back</h1>
        <p className="mb-8 text-muted">Sign in to manage your comic book shelf.</p>

        <form className="grid gap-5" onSubmit={submitLogin}>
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
              autoComplete="current-password"
              required
            />
          </label>

          <div className="flex items-center justify-between gap-4 text-sm">
            <label className="flex items-center gap-2 text-muted" htmlFor="remember">
              <input id="remember" name="remember" type="checkbox" />
              Remember me
            </label>
            <a className="text-link underline underline-offset-4 hover:text-ink" href="#forgot-password">Forgot password?</a>
          </div>

          {error && <p className="m-0 text-sm text-alert" role="alert">{error}</p>}
          <button
            className="h-11 font-bold rounded-button border-2 border-ink bg-brand text-on-brand shadow-press hover:bg-brand-hover active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-muted">
          New to comicreads? <Link className="text-link underline underline-offset-4 hover:text-ink" to="/register">Create an account</Link>
        </p>
      </section>
    </main>
  )
}

export default LoginPage

import { Link } from 'react-router-dom'
import Header from '../components/layout/Header'

function NotFoundPage() {
  return (
    <>
      <Header />
      <main className="px-8 py-12">
        <h1 className="mb-2 text-title">Page not found</h1>
        <p>There's nothing at this address.</p>
        <Link className="text-link underline underline-offset-4 hover:text-ink" to="/">Back to your shelf</Link>
      </main>
    </>
  )
}

export default NotFoundPage

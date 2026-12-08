import { Link } from 'react-router-dom'
import ReadingCard from './ReadingCard'

function CurrentlyReading({ series, isLoading }) {
  return (
    <section>
      <div className="flex items-center justify-between">
        <h1 className="mb-4 text-section font-bold">Currently reading</h1>
      </div>
      {isLoading && <p className="text-sm text-muted">Loading...</p>}
      {!isLoading && series.length === 0 && (
        <p className="text-sm text-muted">
          Nothing in progress — <Link className="text-link underline underline-offset-4 hover:text-ink" to="/browse">browse comics</Link>
        </p>
      )}
      {series.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {series.map((entry) => <ReadingCard key={entry.id} series={entry} />)}
        </div>
      )}
    </section>
  )
}

export default CurrentlyReading

import { formatAverage, ratingCountLabel } from '../../utils/review'
import { Stars } from './StarRating'

// Average stars and rating count. `detailed` adds Story/Art averages and
// the 5-to-1 star distribution.
function RatingSummary({ summary, detailed = false }) {
  const count = summary?.ratingCount ?? 0

  if (count === 0) {
    return <p className="m-0 text-sm text-muted">No ratings yet</p>
  }

  const subScores = [
    ['Story', summary.averageStory, summary.storyCount],
    ['Art', summary.averageArt, summary.artCount],
  ].filter(([, , subCount]) => subCount > 0)

  return (
    <div>
      <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <Stars value={summary.averageRating} />
        <span className="font-bold">{formatAverage(summary.averageRating)}</span>
        <span className="text-muted">· {ratingCountLabel(count)}</span>
        {subScores.map(([label, average]) => (
          <span className="text-muted" key={label}>· {label} {formatAverage(average)}</span>
        ))}
      </p>

      {detailed && (
        <dl className="mt-4 grid max-w-xs grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 text-xs">
          {[5, 4, 3, 2, 1].map((star) => {
            const starCount = summary.distribution?.[star] ?? 0
            return (
              <div className="contents" key={star}>
                <dt className="text-muted">{star} ★</dt>
                <dd className="m-0 h-2 overflow-hidden rounded-full bg-placeholder">
                  <div className="h-full bg-brand" style={{ width: `${(starCount / count) * 100}%` }} />
                </dd>
                <dd className="m-0 text-right text-muted">{starCount}</dd>
              </div>
            )
          })}
        </dl>
      )}
    </div>
  )
}

export default RatingSummary

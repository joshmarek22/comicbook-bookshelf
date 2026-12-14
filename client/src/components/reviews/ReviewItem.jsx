import { useId, useState } from 'react'

import { Stars } from './StarRating'

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

// One reader's rating and review. A spoiler review stays hidden (not in the
// DOM) until the reader asks to see it. `actions` renders below, e.g. Edit.
function ReviewItem({ review, heading, actions }) {
  const [showSpoilers, setShowSpoilers] = useState(false)
  const bodyId = useId()
  const isHidden = review.containsSpoilers && !showSpoilers
  const subScores = [['Story', review.storyRating], ['Art', review.artRating]]
    .filter(([, value]) => value != null)

  return (
    <article className="border-b border-line py-4 last:border-b-0">
      <header className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-bold">{heading ?? review.user?.name ?? 'A reader'}</span>
        <Stars value={review.rating} label={`Rated ${review.rating} out of 5 stars`} />
        {subScores.map(([label, value]) => (
          <span className="text-xs text-muted" key={label}>{label} {value}/5</span>
        ))}
        <time className="text-xs text-muted" dateTime={review.updatedAt}>
          {dateFormat.format(new Date(review.updatedAt ?? review.createdAt))}
        </time>
      </header>

      {review.body && (
        isHidden ? (
          <p className="m-0 flex flex-wrap items-center gap-3 text-sm text-muted">
            This review contains spoilers.
            <button
              aria-expanded="false"
              className="text-link underline underline-offset-4 hover:text-ink"
              onClick={() => setShowSpoilers(true)}
              type="button"
            >
              Show review
            </button>
          </p>
        ) : (
          <>
            <p className="m-0 max-w-prose whitespace-pre-line text-sm leading-relaxed" id={bodyId}>
              {review.body}
            </p>
            {review.containsSpoilers && (
              <button
                aria-controls={bodyId}
                aria-expanded="true"
                className="mt-2 text-xs text-muted underline underline-offset-4 hover:text-ink"
                onClick={() => setShowSpoilers(false)}
                type="button"
              >
                Hide spoilers
              </button>
            )}
          </>
        )
      )}

      {actions && <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">{actions}</div>}
    </article>
  )
}

export default ReviewItem

import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import RatingSummary from './RatingSummary'
import ReviewForm from './ReviewForm'
import ReviewItem from './ReviewItem'

// "Ratings & reviews" for an issue or series. `reviews` is the useReviews()
// result for it; `subject` names it in labels ("Saga #1").
function ReviewsSection({ reviews, subject }) {
  const location = useLocation()
  const [isEditing, setIsEditing] = useState(false)
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState('')
  const { summary, mine, status, error, total, canReview } = reviews
  const others = reviews.reviews

  async function save(draft) {
    await reviews.save(draft)
    setIsEditing(false)
  }

  async function confirmDelete() {
    setIsDeleting(true)
    setActionError('')
    try {
      await reviews.remove()
      setIsConfirmingDelete(false)
    } catch (deleteError) {
      setActionError(deleteError.message)
    } finally {
      setIsDeleting(false)
    }
  }

  function renderMine() {
    if (!canReview) {
      return (
        <Link
          className="inline-block px-4 py-3 text-sm font-medium rounded-button border-2 border-link text-link hover:bg-link hover:text-key"
          state={{ from: location.pathname }}
          to="/login"
        >
          Sign in to rate this
        </Link>
      )
    }

    if (!mine || isEditing) {
      return (
        <ReviewForm
          key={mine?.updatedAt ?? 'new'}
          onCancel={mine ? () => setIsEditing(false) : undefined}
          onSave={save}
          review={mine}
          subject={subject}
        />
      )
    }

    return (
      <div className="border border-line bg-surface px-4">
        <ReviewItem
          actions={isConfirmingDelete ? (
            <>
              <span>Delete your rating{mine.body ? ' and review' : ''}?</span>
              <button
                className="font-bold text-alert underline underline-offset-4 disabled:opacity-50"
                disabled={isDeleting}
                onClick={confirmDelete}
                type="button"
              >
                {isDeleting ? 'Deleting...' : 'Yes, delete'}
              </button>
              <button
                className="text-muted underline underline-offset-4 hover:text-ink disabled:opacity-50"
                disabled={isDeleting}
                onClick={() => setIsConfirmingDelete(false)}
                type="button"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                className="text-link underline underline-offset-4 hover:text-ink"
                onClick={() => setIsEditing(true)}
                type="button"
              >
                Edit
              </button>
              <button
                className="text-muted underline underline-offset-4 hover:text-ink"
                onClick={() => setIsConfirmingDelete(true)}
                type="button"
              >
                Delete
              </button>
            </>
          )}
          heading="Your rating"
          review={mine}
        />
        {actionError && <p className="mb-4 mt-0 text-sm text-alert" role="alert">{actionError}</p>}
      </div>
    )
  }

  return (
    <section aria-labelledby="reviews-heading" className="border-t border-line pt-8">
      <h2 className="mb-4 mt-0 text-xl" id="reviews-heading">Ratings &amp; reviews</h2>

      {status === 'loading' && <p className="text-muted">Loading ratings...</p>}
      {status === 'error' && <p role="alert">{error}</p>}

      {status === 'ready' && (
        <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
          <RatingSummary detailed summary={summary} />

          <div className="min-w-0">
            <div className="mb-8">{renderMine()}</div>

            <h3 className="mb-2 mt-0 text-section">
              {total === 0 ? 'No reviews from other readers yet' : `Reviews (${total})`}
            </h3>
            {others.map((review) => <ReviewItem key={review.id} review={review} />)}

            {others.length < total && (
              <button
                className="mt-4 px-5 py-3 text-sm font-medium rounded-button border-2 border-link text-link hover:bg-link hover:text-key disabled:opacity-50"
                disabled={reviews.isLoadingMore}
                onClick={reviews.loadMore}
                type="button"
              >
                {reviews.isLoadingMore ? 'Loading reviews...' : 'More reviews'}
              </button>
            )}
            {error && <p className="mt-4 text-sm" role="alert">{error}</p>}
          </div>
        </div>
      )}
    </section>
  )
}

export default ReviewsSection

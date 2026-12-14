import { useState } from 'react'

import { MAX_REVIEW_LENGTH, toDraft, validateDraft } from '../../utils/review'
import { StarInput } from './StarRating'

// Rate and review form. `review` pre-fills it when editing.
// `onSave(draft)` should throw on failure; its message is shown here.
function ReviewForm({ review, onSave, onCancel, subject }) {
  const [draft, setDraft] = useState(() => toDraft(review))
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const update = (field) => (value) => setDraft((current) => ({ ...current, [field]: value }))
  const hasText = draft.body.trim() !== ''
  const length = draft.body.trim().length

  async function handleSubmit(event) {
    event.preventDefault()
    const problem = validateDraft(draft)
    if (problem) {
      setError(problem)
      return
    }
    setIsSaving(true)
    setError('')
    try {
      await onSave(draft)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="grid max-w-prose gap-4 border border-line bg-surface p-4" onSubmit={handleSubmit}>
      <div>
        <p className="mb-1 mt-0 text-sm font-bold">Your rating</p>
        <StarInput
          disabled={isSaving}
          label={`Your rating for ${subject}`}
          onChange={update('rating')}
          value={draft.rating}
        />
      </div>

      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <div>
          <p className="mb-1 mt-0 text-sm text-muted">Story <span className="text-xs">(optional)</span></p>
          <StarInput
            clearable
            disabled={isSaving}
            label={`Story rating for ${subject}`}
            onChange={update('storyRating')}
            size="small"
            value={draft.storyRating}
          />
        </div>
        <div>
          <p className="mb-1 mt-0 text-sm text-muted">Art <span className="text-xs">(optional)</span></p>
          <StarInput
            clearable
            disabled={isSaving}
            label={`Art rating for ${subject}`}
            onChange={update('artRating')}
            size="small"
            value={draft.artRating}
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm text-muted" htmlFor="review-body">
          Review <span className="text-xs">(optional)</span>
        </label>
        <textarea
          className="block min-h-32 w-full rounded-button border border-line bg-bg p-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-link"
          disabled={isSaving}
          id="review-body"
          maxLength={MAX_REVIEW_LENGTH + 200}
          onChange={(event) => update('body')(event.target.value)}
          placeholder="What did you think?"
          value={draft.body}
        />
        <p className={`mb-0 mt-1 text-right text-xs ${length > MAX_REVIEW_LENGTH ? 'text-alert' : 'text-muted'}`}>
          {length.toLocaleString('en-US')} / {MAX_REVIEW_LENGTH.toLocaleString('en-US')}
        </p>
      </div>

      <label className={`flex items-center gap-2 text-sm ${hasText ? '' : 'text-muted'}`}>
        <input
          checked={hasText && draft.containsSpoilers}
          disabled={isSaving || !hasText}
          onChange={(event) => update('containsSpoilers')(event.target.checked)}
          type="checkbox"
        />
        Contains spoilers
      </label>

      {error && <p className="m-0 text-sm text-alert" role="alert">{error}</p>}

      <div className="flex flex-wrap gap-3">
        <button
          className="h-11 px-4 font-bold rounded-button border-2 border-ink bg-brand text-on-brand shadow-press hover:bg-brand-hover active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
          disabled={isSaving}
          type="submit"
        >
          {isSaving ? 'Saving...' : 'Save'}
        </button>
        {onCancel && (
          <button
            className="h-11 px-4 text-sm font-medium rounded-button border-2 border-line text-muted hover:text-ink disabled:opacity-50"
            disabled={isSaving}
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

export default ReviewForm

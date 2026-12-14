import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import Header from '../components/layout/Header'
import StatusButtons from '../components/reading/StatusButtons'
import RatingSummary from '../components/reviews/RatingSummary'
import ReviewsSection from '../components/reviews/ReviewsSection'
import { useCurrentUser } from '../context/currentUser'
import { useReviews } from '../hooks/useReviews'
import { readJson } from '../utils/http'
import { getIssueTitle } from '../utils/issue'
import { removeIssue, saveIssueStatus } from '../utils/readingListApi'

// Comic Vine descriptions are HTML. Read them as plain text so nothing from
// the API is ever injected into the page as markup.
function toPlainText(html) {
  if (!html) return ''
  return new DOMParser().parseFromString(html, 'text/html').body.textContent.trim()
}

function IssuePage() {
  const location = useLocation()
  const { issueId } = useParams()
  const { user, status: sessionStatus } = useCurrentUser()
  const userId = user?.id
  const [issue, setIssue] = useState(null)
  const [listItem, setListItem] = useState(null)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (sessionStatus === 'checking') return undefined
    const controller = new AbortController()

    async function load() {
      setStatus('loading')
      setError('')
      try {
        const issueResponse = await fetch(`/api/v1/comics/${issueId}`, {
          signal: controller.signal,
          cache: 'no-store',
        })
        const issuePayload = await readJson(issueResponse, 'Unable to load this issue')

        let savedItem = null
        if (userId != null) {
          const listResponse = await fetch(`/api/v1/users/${userId}/reading-list`, {
            credentials: 'include',
            signal: controller.signal,
          })
          const list = await readJson(listResponse, 'Unable to load your reading list')
          savedItem = list.find((item) => String(item.comic_vine_comic_id) === String(issueId)) ?? null
        }

        setIssue(issuePayload)
        setListItem(savedItem)
        setStatus('ready')
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message)
          setStatus('error')
        }
      }
    }

    load()
    return () => controller.abort()
  }, [issueId, userId, sessionStatus])

  async function run(action) {
    setIsSaving(true)
    setActionError('')
    try {
      await action()
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  function setReadingStatus(nextStatus) {
    if (listItem?.status === nextStatus) return
    return run(async () => {
      setListItem(await saveIssueStatus({ userId, issue, savedItem: listItem, status: nextStatus }))
    })
  }

  function removeFromList() {
    return run(async () => {
      await removeIssue({ userId, issueId: issue.id })
      setListItem(null)
    })
  }

  const title = issue ? getIssueTitle(issue) : ''
  const description = toPlainText(issue?.description) || issue?.deck || ''
  const cover = issue?.image?.medium_url || issue?.image?.small_url
  const reviews = useReviews('issue', issueId, { title: title || undefined, volumeId: issue?.volume?.id })

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1280px] px-5 py-8 md:px-8">
        {issue?.volume?.id ? (
          <Link
            className="text-sm text-link underline underline-offset-4 hover:text-ink"
            to={`/browse/volumes/${issue.volume.id}`}
          >
            Back to {issue.volume.name || 'series'}
          </Link>
        ) : (
          <Link className="text-sm text-link underline underline-offset-4 hover:text-ink" to="/browse">Back to browse</Link>
        )}

        {status === 'loading' && <p className="mt-8 text-muted">Loading issue...</p>}
        {status === 'error' && <p className="mt-8" role="alert">{error}</p>}

        {status === 'ready' && issue && (
          <>
            <section className="my-8 flex flex-wrap gap-6">
              <div className="aspect-[2/3] w-40 shrink-0 overflow-hidden border border-line bg-placeholder halftone rounded-cover sm:w-56">
                {cover && <img className="h-full w-full object-cover" src={cover} alt={`${title} cover`} />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="mb-2 text-sm font-medium text-muted">
                  Issue{issue.issue_number ? ` #${issue.issue_number}` : ''}
                  {issue.volume?.name && (
                    <>
                      {' · '}
                      <Link className="text-link underline underline-offset-4 hover:text-ink" to={`/browse/volumes/${issue.volume.id}`}>
                        {issue.volume.name}
                      </Link>
                    </>
                  )}
                </p>
                <h1 className="mb-2 mt-0 text-title">{title}</h1>
                <p className="mb-3 text-sm text-muted">{issue.cover_date || 'Cover date unknown'}</p>
                <div className="mb-6">
                  <RatingSummary summary={reviews.summary} />
                </div>

                {user ? (
                  <div className="mb-6 max-w-sm">
                    <p className="mb-2 text-sm text-muted">
                      {listItem ? 'On your list' : 'Add to your list'}
                    </p>
                    <StatusButtons
                      current={listItem?.status ?? null}
                      disabled={isSaving}
                      onChange={setReadingStatus}
                      size="large"
                      title={title}
                    />
                    {listItem && (
                      <button
                        className="mt-3 text-sm text-muted underline underline-offset-4 hover:text-ink disabled:opacity-50"
                        disabled={isSaving}
                        onClick={removeFromList}
                        type="button"
                      >
                        Remove from list
                      </button>
                    )}
                    {actionError && <p className="mt-3 text-sm" role="alert">{actionError}</p>}
                  </div>
                ) : (
                  <Link
                    className="mb-6 inline-block px-4 py-3 text-sm font-medium rounded-button border-2 border-link text-link hover:bg-link hover:text-key"
                    to="/login"
                    state={{ from: location.pathname }}
                  >
                    Sign in to add to your shelf
                  </Link>
                )}

                {description && (
                  <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed">{description}</p>
                )}
              </div>
            </section>

            <ReviewsSection reviews={reviews} subject={title} />
          </>
        )}
      </main>
    </>
  )
}

export default IssuePage

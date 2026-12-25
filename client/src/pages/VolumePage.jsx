import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import Header from '../components/layout/Header'
import StatusButtons from '../components/reading/StatusButtons'
import { Stars } from '../components/reviews/StarRating'
import RatingSummary from '../components/reviews/RatingSummary'
import ReviewsSection from '../components/reviews/ReviewsSection'
import { useCurrentUser } from '../context/currentUser'
import { useReviews } from '../hooks/useReviews'
import { readJson } from '../utils/http'
import { getIssueTitle } from '../utils/issue'
import { indexByIssueId, saveIssueStatus } from '../utils/readingListApi'
import { formatAverage } from '../utils/review'
import { fetchRatingSummaries } from '../utils/reviewApi'
import { fetchVolumeWriters } from '../utils/volumeApi'

const ISSUE_PAGE_SIZE = 24

function VolumePage() {
  const location = useLocation()
  const { volumeId } = useParams()
  const { user, status: sessionStatus } = useCurrentUser()
  const userId = user?.id
  const [volume, setVolume] = useState(null)
  const [issues, setIssues] = useState([])
  const [total, setTotal] = useState(0)
  const [savedItems, setSavedItems] = useState(new Map())
  const [updatingIssueIds, setUpdatingIssueIds] = useState(new Set())
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [issueRatings, setIssueRatings] = useState({})
  const [writerData, setWriterData] = useState({ volumeId: null, names: [], error: '' })
  const reviews = useReviews('volume', volumeId, { title: volume?.name || undefined })

  useEffect(() => {
    if (!volume || String(volume.id) !== volumeId) return undefined

    const controller = new AbortController()
    fetchVolumeWriters([Number(volume.id)], controller.signal)
      .then(({ results }) => {
        if (controller.signal.aborted) return
        const writers = results.find(({ id }) => id === Number(volume.id))?.writers ?? []
        setWriterData({ volumeId: String(volume.id), names: writers, error: '' })
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setWriterData({
            volumeId: String(volume.id),
            names: [],
            error: requestError.message,
          })
        }
      })

    return () => controller.abort()
  }, [volume, volumeId])

  // Average ratings for the issues shown, fetched again as more load.
  const issueIdsKey = issues.map((issue) => issue.id).join(',')
  useEffect(() => {
    if (!issueIdsKey) return undefined
    const controller = new AbortController()
    fetchRatingSummaries({ ids: issueIdsKey.split(','), signal: controller.signal })
      .then(setIssueRatings)
      .catch(() => {
        // Ratings are extra: the grid still works without them.
      })
    return () => controller.abort()
  }, [issueIdsKey])

  useEffect(() => {
    const controller = new AbortController()

    Promise.all([
      fetch(`/api/v1/comics/volumes/${volumeId}`, {
        signal: controller.signal,
        cache: 'no-store',
      }),
      fetch(`/api/v1/comics/volumes/${volumeId}/issues?limit=${ISSUE_PAGE_SIZE}&offset=0`, {
        signal: controller.signal,
        cache: 'no-store',
      }),
    ])
      .then(async ([volumeResponse, issuesResponse]) => {
        const [volumePayload, issuesPayload] = await Promise.all([
          readJson(volumeResponse, 'Unable to load this series'),
          readJson(issuesResponse, 'Unable to load issues'),
        ])
        setVolume(volumePayload)
        setIssues(issuesPayload.results ?? [])
        setTotal(issuesPayload.total ?? 0)
        setStatus('ready')
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message)
          setStatus('error')
        }
      })

    return () => controller.abort()
  }, [volumeId])

  // The signed-in reader's saved issues, so each issue shows its status.
  // Bumping listVersion loads them again.
  const [listVersion, setListVersion] = useState(0)
  useEffect(() => {
    if (sessionStatus === 'checking' || userId == null) return undefined
    const controller = new AbortController()

    fetch(`/api/v1/users/${userId}/reading-list`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then((response) => readJson(response, 'Unable to load your reading list'))
      .then((list) => setSavedItems(indexByIssueId(list)))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })

    return () => controller.abort()
  }, [sessionStatus, userId, listVersion])

  async function loadMoreIssues() {
    setIsLoadingMore(true)
    setError('')
    try {
      const response = await fetch(
        `/api/v1/comics/volumes/${volumeId}/issues?limit=${ISSUE_PAGE_SIZE}&offset=${issues.length}`,
        { cache: 'no-store' },
      )
      const payload = await readJson(response, 'Unable to load more issues')
      setIssues((current) => [...current, ...(payload.results ?? [])])
      setTotal(payload.total ?? total)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsLoadingMore(false)
    }
  }

  async function addEntireVolume() {
    setIsSaving(true)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/v1/users/${userId}/reading-list/volumes/${volumeId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ volumeTitle: volume.name || `Volume ${volumeId}` }),
      })
      const payload = await readJson(response, 'Unable to add issues')
      setMessage(`${payload.added} added; ${payload.skipped} already on your shelf.`)
      setListVersion((version) => version + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function changeIssueStatus(issue, nextStatus) {
    const key = String(issue.id)
    const savedItem = savedItems.get(key)
    if (savedItem?.status === nextStatus) return

    setError('')
    setUpdatingIssueIds((current) => new Set(current).add(key))
    try {
      const saved = await saveIssueStatus({
        userId,
        issue: { ...issue, volume: { id: Number(volumeId), name: volume.name } },
        savedItem,
        status: nextStatus,
      })
      setSavedItems((current) => new Map(current).set(key, saved))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setUpdatingIssueIds((current) => {
        const next = new Set(current)
        next.delete(key)
        return next
      })
    }
  }

  const issueTitle = (issue) => getIssueTitle(issue, volume?.name)
  const savedCount = issues.filter((issue) => savedItems.has(String(issue.id))).length
  const currentWriterData = writerData.volumeId === String(volume?.id) ? writerData : null

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1280px] px-5 py-8 md:px-8">
        <Link className="text-sm text-link underline underline-offset-4 hover:text-ink" to="/browse">Back to browse</Link>

        {status === 'loading' && <p className="mt-8 text-muted">Loading series...</p>}
        {status === 'error' && <p className="mt-8" role="alert">{error}</p>}

        {status === 'ready' && volume && (
          <>
            <section className="my-8 flex flex-wrap gap-6 border-b border-line pb-8">
              <div className="aspect-[2/3] w-36 shrink-0 overflow-hidden border border-line bg-placeholder halftone rounded-cover sm:w-48">
                {volume.image?.small_url && (
                  <img
                    className="h-full w-full object-cover"
                    src={volume.image.small_url}
                    alt={`${volume.name || 'Series'} cover`}
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="mb-2 text-sm font-medium text-muted">Series</p>
                <h1 className="mb-2 mt-0 text-title">{volume.name || 'Untitled series'}</h1>
                <p className="mb-3 text-sm text-muted">
                  {volume.start_year || 'Year unknown'} · {total} issues
                </p>
                {currentWriterData?.names.length > 0 && (
                  <p className="mb-3 text-sm text-muted">
                    By {currentWriterData.names.join(', ')}
                  </p>
                )}
                {currentWriterData?.error && (
                  <p className="mb-3 text-sm text-muted" role="alert">
                    {currentWriterData.error}
                  </p>
                )}
                <div className="mb-6">
                  <RatingSummary summary={reviews.summary} />
                </div>
                {user ? (
                  <div className="flex flex-wrap gap-3">
                    <button
                      className="h-11 px-4 font-bold rounded-button border-2 border-ink bg-brand text-on-brand shadow-press hover:bg-brand-hover active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                      disabled={isSaving || total === 0}
                      onClick={addEntireVolume}
                      type="button"
                    >
                      {isSaving ? 'Adding...' : 'Add entire book'}
                    </button>
                  </div>
                ) : (
                  <Link
                    className="inline-block px-4 py-3 text-sm font-medium rounded-button border-2 border-link text-link hover:bg-link hover:text-key"
                    to="/login"
                    state={{ from: location.pathname }}
                  >
                    Sign in to add to your shelf
                  </Link>
                )}
              </div>
            </section>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="m-0 text-xl">Issues</h2>
              <p className="m-0 text-sm text-muted">
                {user ? `${savedCount} of ${issues.length} shown on your list · ` : ''}Showing {issues.length} of {total}
              </p>
            </div>

            {issues.length === 0 && <p className="text-muted">No issues found.</p>}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {issues.map((issue) => {
                const key = String(issue.id)
                return (
                  <div className="flex min-w-0 gap-3 border border-line bg-surface p-3" key={issue.id}>
                    <Link className="shrink-0" to={`/browse/issues/${issue.id}`} tabIndex={-1} aria-hidden="true">
                      <div className="h-16 w-11 overflow-hidden bg-placeholder halftone">
                        {issue.image?.small_url && (
                          <img className="h-full w-full object-cover" src={issue.image.small_url} alt="" loading="lazy" />
                        )}
                      </div>
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        className="block truncate text-sm text-link underline underline-offset-4 hover:text-ink"
                        to={`/browse/issues/${issue.id}`}
                      >
                        {issueTitle(issue)}
                      </Link>
                      <span className="mb-2 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                        {issue.cover_date || 'Date unknown'}
                        {issueRatings[key] && (
                          <span className="flex items-center gap-1">
                            <Stars value={issueRatings[key].averageRating} />
                            {formatAverage(issueRatings[key].averageRating)} ({issueRatings[key].ratingCount})
                          </span>
                        )}
                      </span>
                      {user && (
                        <StatusButtons
                          current={savedItems.get(key)?.status ?? null}
                          disabled={updatingIssueIds.has(key)}
                          onChange={(value) => changeIssueStatus(issue, value)}
                          title={issueTitle(issue)}
                        />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {issues.length < total && (
              <button
                className="mt-6 px-5 py-3 text-sm font-medium rounded-button border-2 border-link text-link hover:bg-link hover:text-key"
                disabled={isLoadingMore}
                onClick={loadMoreIssues}
                type="button"
              >
                {isLoadingMore ? 'Loading issues...' : 'View more issues'}
              </button>
            )}

            <div className="mt-12">
              <ReviewsSection reviews={reviews} subject={volume.name || 'this series'} />
            </div>
          </>
        )}

        {error && status === 'ready' && <p className="mt-4" role="alert">{error}</p>}
        {message && <p className="mt-4" role="status">{message}</p>}
      </main>
    </>
  )
}

export default VolumePage

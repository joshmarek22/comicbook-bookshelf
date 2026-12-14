import { useCallback, useEffect, useState } from 'react'

import { useCurrentUser } from '../context/currentUser'
import { deleteReview, fetchReviews, saveReview } from '../utils/reviewApi'
import { EMPTY_SUMMARY, toReviewBody } from '../utils/review'

// Ratings and reviews for one issue or series, plus the signed-in reader's own.
// `snapshot` ({ title, volumeId }) is sent with saves so the server keeps a label.
export function useReviews(targetType, targetId, snapshot = {}) {
  const { user, status: sessionStatus } = useCurrentUser()
  const userId = user?.id
  const [summary, setSummary] = useState(EMPTY_SUMMARY)
  const [mine, setMine] = useState(null)
  const [reviews, setReviews] = useState([])
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  useEffect(() => {
    // Wait for the session so the reader's own review comes back too.
    if (sessionStatus === 'checking' || targetId == null) return undefined
    const controller = new AbortController()

    async function load() {
      setStatus('loading')
      setError('')
      try {
        const payload = await fetchReviews({ targetType, targetId, signal: controller.signal })
        setSummary(payload.summary ?? EMPTY_SUMMARY)
        setMine(payload.mine ?? null)
        setReviews(payload.reviews ?? [])
        setTotal(payload.total ?? 0)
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
  }, [targetType, targetId, sessionStatus, userId])

  const loadMore = useCallback(async () => {
    setIsLoadingMore(true)
    setError('')
    try {
      const payload = await fetchReviews({ targetType, targetId, offset: reviews.length })
      setReviews((current) => [...current, ...(payload.reviews ?? [])])
      setTotal(payload.total ?? 0)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsLoadingMore(false)
    }
  }, [targetType, targetId, reviews.length])

  const { title, volumeId } = snapshot
  // Throws on failure so the form can show the message next to itself.
  const save = useCallback(async (draft) => {
    const payload = await saveReview({
      targetType,
      targetId,
      body: toReviewBody(draft, { title, volumeId }),
    })
    setMine(payload.review)
    setSummary(payload.summary)
    return payload.review
  }, [targetType, targetId, title, volumeId])

  const remove = useCallback(async () => {
    await deleteReview({ targetType, targetId })
    // The new average needs the server, so read the summary again.
    const payload = await fetchReviews({ targetType, targetId })
    setMine(null)
    setSummary(payload.summary ?? EMPTY_SUMMARY)
    setReviews(payload.reviews ?? [])
    setTotal(payload.total ?? 0)
  }, [targetType, targetId])

  return {
    summary,
    mine,
    reviews,
    total,
    status,
    error,
    isLoadingMore,
    canReview: userId != null,
    loadMore,
    save,
    remove,
  }
}

import { useEffect, useMemo, useState } from 'react'
import Header from '../components/layout/Header'
import VolumeCard from '../components/VolumeCard'
import { fetchVolumeWriters } from '../utils/volumeApi'
import {
  filterAdultVolumes,
  filterVolumesBySearch,
  rankVolumes,
} from '../utils/volumeSearch'

function BrowsePage() {
  const [volumes, setVolumes] = useState([])
  const [visibleCount, setVisibleCount] = useState(24)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [searchVersion, setSearchVersion] = useState(0)
  const [sort, setSort] = useState('relevance')
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [writersByVolume, setWritersByVolume] = useState({})
  const [writersError, setWritersError] = useState({ key: '', message: '' })

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams({ limit: '100' })
    if (query) params.set('search', query)

    fetch(`/api/v1/comics/volumes?${params}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load series')
        return response.json()
      })
      .then((payload) => {
        setVolumes(filterAdultVolumes(payload.results ?? []))
        setVisibleCount(24)
        setStatus('ready')
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message)
          setStatus('error')
        }
      })

    return () => controller.abort()
  }, [query, searchVersion])

  const visibleVolumes = useMemo(() => {
    const matchingVolumes = filterVolumesBySearch(volumes, query)

    if (sort === 'relevance') {
      return rankVolumes(matchingVolumes, query)
    }

    return matchingVolumes.sort((a, b) => {
      if (sort === 'title') return (a.name || '').localeCompare(b.name || '')

      const aYear = Number(a.start_year) || 0
      const bYear = Number(b.start_year) || 0
      return sort === 'oldest' ? aYear - bYear : bYear - aYear
    })
  }, [volumes, query, sort])

  const visibleVolumeIds = useMemo(() => (
    [...new Set(visibleVolumes
      .slice(0, visibleCount)
      .map(({ id }) => Number(id))
      .filter((id) => Number.isSafeInteger(id) && id > 0))]
      .sort((a, b) => a - b)
  ), [visibleVolumes, visibleCount])
  const visibleVolumeKey = visibleVolumeIds.join(',')

  useEffect(() => {
    if (status !== 'ready' || visibleVolumeIds.length === 0) return

    const controller = new AbortController()

    fetchVolumeWriters(visibleVolumeIds, controller.signal)
      .then(({ results }) => {
        if (controller.signal.aborted) return
        setWritersByVolume(Object.fromEntries(
          results.map(({ id, writers }) => [String(id), writers]),
        ))
        setWritersError({ key: '', message: '' })
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setWritersError({ key: visibleVolumeKey, message: requestError.message })
        }
      })

    return () => controller.abort()
  }, [status, visibleVolumeIds, visibleVolumeKey])

  function submitSearch(event) {
    event.preventDefault()
    setStatus('loading')
    setError('')
    setQuery(search.trim())
    setSort('relevance')
    setSearchVersion((version) => version + 1)
  }

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1280px] px-5 py-8 md:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div>
            <p className="mb-2 text-sm font-medium text-muted">Comic Vine collection</p>
            <h1 className="m-0 text-title">Browse series</h1>
          </div>
          <form className="flex w-full max-w-[420px] gap-2" onSubmit={submitSearch}>
            <label className="sr-only" htmlFor="browse-search">Search series</label>
            <input
              className="h-10 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-ink outline-offset-2 focus:outline-2 focus:outline-link"
              id="browse-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search series"
            />
            <button className="px-4 text-sm font-bold rounded-button border-2 border-ink bg-brand text-on-brand shadow-press hover:bg-brand-hover active:translate-x-0.5 active:translate-y-0.5 active:shadow-none" type="submit">
              Search
            </button>
          </form>
        </div>

        <div className="mb-8 flex flex-wrap gap-3">
          <label className="flex items-center gap-2 text-sm text-muted">
            Sort
            <select
              className="h-10 rounded-button border border-line bg-surface px-3 text-ink"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="relevance">Relevance</option>
              <option value="newest">Newest series first</option>
              <option value="oldest">Oldest series first</option>
              <option value="title">Title A-Z</option>
            </select>
          </label>
        </div>

        {status === 'loading' && <p className="text-muted">Loading series...</p>}
        {status === 'error' && <p role="alert">{error}</p>}
        {status === 'ready' && visibleVolumes.length === 0 && (
          <p className="text-muted">No series found.</p>
        )}
        {status === 'ready' && visibleVolumes.length > 0 && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {visibleVolumes.slice(0, visibleCount).map((volume) => (
              <VolumeCard
                key={volume.id}
                volume={volume}
                authors={writersByVolume[String(volume.id)]}
              />
            ))}
          </div>
        )}
        {status === 'ready' && writersError.key === visibleVolumeKey && writersError.message && (
          <p className="mt-4" role="alert">{writersError.message}</p>
        )}
        {status === 'ready' && visibleCount < visibleVolumes.length && (
          <button
            className="mt-8 px-5 py-3 text-sm font-medium rounded-button border-2 border-link text-link hover:bg-link hover:text-key"
            type="button"
            onClick={() => setVisibleCount((count) => Math.min(count + 24, visibleVolumes.length))}
          >
            View more series
          </button>
        )}
      </main>
    </>
  )
}

export default BrowsePage

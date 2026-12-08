import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Header from '../components/layout/Header'
import VolumeCard from '../components/VolumeCard'
import StatusButtons from '../components/reading/StatusButtons'
import { readJson, useReadingList } from '../hooks/useReadingList'
import { groupItemsByStatus } from '../utils/readingList'
import { removeIssue } from '../utils/readingListApi'

function getIssueTitle(item) {
  return item.title_snapshot || `Issue #${item.comic_vine_comic_id}`
}

function ReadingListPage() {
  const {
    user,
    items,
    volumeDetails,
    status,
    error,
    detailsError,
    replaceItem,
    removeItem,
  } = useReadingList()
  const userId = user?.id
  const { hash } = useLocation()
  const [statusError, setStatusError] = useState('')
  const [updatingItemIds, setUpdatingItemIds] = useState(new Set())

  useEffect(() => {
    if (status !== 'ready' || !hash) return
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
  }, [status, hash])

  const sections = groupItemsByStatus(items)

  async function changeItemStatus(item, nextStatus) {
    if (item.status === nextStatus) return

    setStatusError('')
    setUpdatingItemIds((current) => new Set(current).add(item.id))
    try {
      const response = await fetch(
        `/api/v1/users/${userId}/reading-list/${item.comic_vine_comic_id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ status: nextStatus }),
        },
      )
      const updatedItem = await readJson(response, 'Unable to update reading status')
      replaceItem(updatedItem)
    } catch (requestError) {
      setStatusError(requestError.message)
    } finally {
      setUpdatingItemIds((current) => {
        const next = new Set(current)
        next.delete(item.id)
        return next
      })
    }
  }

  async function removeFromList(item) {
    setStatusError('')
    setUpdatingItemIds((current) => new Set(current).add(item.id))
    try {
      await removeIssue({ userId, issueId: item.comic_vine_comic_id })
      removeItem(item)
    } catch (requestError) {
      setStatusError(requestError.message)
      setUpdatingItemIds((current) => {
        const next = new Set(current)
        next.delete(item.id)
        return next
      })
    }
  }

  function renderIssueRows(group) {
    return (
      <ul className="m-0 list-none divide-y divide-line p-0">
        {group.items.map((item) => (
          <li className="py-2" key={item.id}>
            <div className="flex items-baseline justify-between gap-2">
              <Link
                className="min-w-0 truncate text-sm text-link underline underline-offset-4 hover:text-ink"
                to={`/browse/issues/${item.comic_vine_comic_id}`}
              >
                {getIssueTitle(item)}
              </Link>
              <button
                aria-label={`Remove ${getIssueTitle(item)} from your list`}
                className="shrink-0 text-xs text-muted underline underline-offset-4 hover:text-ink disabled:opacity-50"
                disabled={updatingItemIds.has(item.id)}
                onClick={() => removeFromList(item)}
                type="button"
              >
                Remove
              </button>
            </div>
            <div className="mt-2">
              <StatusButtons
                current={item.status}
                disabled={updatingItemIds.has(item.id)}
                onChange={(value) => changeItemStatus(item, value)}
                title={getIssueTitle(item)}
              />
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1280px] px-5 py-8 md:px-8">
        <h1 className="mb-2 mt-0 text-title">My reading list</h1>
        <p className="mb-8 text-sm text-muted">
          Track each saved issue as want to read, currently reading, or finished.
        </p>

        {status === 'loading' && <p className="text-muted">Loading your reading list...</p>}
        {status === 'error' && <p role="alert">{error}</p>}
        {detailsError && <p role="alert">{detailsError}</p>}
        {statusError && <p role="alert">{statusError}</p>}
        {status === 'ready' && sections.map((section) => {
          const volumeGroups = section.groups.filter((group) => group.id != null)
          const ungroupedGroup = section.groups.find((group) => group.id == null)

          return (
            <section className="mt-10 scroll-mt-6 first:mt-0" id={section.status} key={section.status}>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
                <h2 className="m-0 text-xl">{section.label}</h2>
                <p className="m-0 text-sm text-muted">
                  {volumeGroups.length} series · {section.issueCount} {section.issueCount === 1 ? 'issue' : 'issues'}
                </p>
              </div>

              {section.issueCount === 0 && (
                <p className="text-sm text-muted">No saved issues in this section.</p>
              )}

              {volumeGroups.length > 0 && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                  {volumeGroups.map((group) => (
                    <div className="min-w-0" key={group.id}>
                      <VolumeCard
                        volume={{
                          ...(volumeDetails[String(group.id)] || {}),
                          id: group.id,
                          name: volumeDetails[String(group.id)]?.name || group.title,
                        }}
                        detail={`${group.items.length} saved ${group.items.length === 1 ? 'issue' : 'issues'}`}
                      />
                      <details className="mt-2 border-t border-line">
                        <summary className="cursor-pointer py-2 text-xs text-muted">
                          Update issue statuses
                        </summary>
                        {renderIssueRows(group)}
                      </details>
                    </div>
                  ))}
                </div>
              )}

              {ungroupedGroup && (
                <div className="mt-6 border-t border-line pt-4">
                  <h3 className="mb-2 mt-0 text-base">Ungrouped issues</h3>
                  <p className="mb-2 text-sm text-muted">
                    These saved issues predate series grouping.
                  </p>
                  {renderIssueRows(ungroupedGroup)}
                </div>
              )}
            </section>
          )
        })}
      </main>
    </>
  )
}

export default ReadingListPage

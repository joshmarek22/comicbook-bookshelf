import { readJson } from './http.js'
import { toReadingListEntry } from './issue.js'

// Sets an issue's reading status: adds it to the list if it isn't saved yet,
// otherwise changes the saved row. Resolves to the saved reading-list item.
export async function saveIssueStatus({ userId, issue, savedItem, status }) {
  const base = `/api/v1/users/${userId}/reading-list`
  const response = savedItem
    ? await fetch(`${base}/${issue.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status }),
    })
    : await fetch(base, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(toReadingListEntry(issue, status)),
    })
  return readJson(response, savedItem ? 'Unable to update reading status' : 'Unable to add this issue')
}

// Removes an issue from the list. A 404 means it was already gone.
export async function removeIssue({ userId, issueId }) {
  const response = await fetch(`/api/v1/users/${userId}/reading-list/${issueId}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  if (!response.ok && response.status !== 404) {
    await readJson(response, 'Unable to remove this issue')
  }
}

// Saved reading-list items keyed by Comic Vine issue id.
export function indexByIssueId(items) {
  return new Map(items.map((item) => [String(item.comic_vine_comic_id), item]))
}

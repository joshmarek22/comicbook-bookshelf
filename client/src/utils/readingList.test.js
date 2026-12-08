import assert from 'node:assert/strict'
import test from 'node:test'
import { groupItemsByStatus, removeListItem, replaceListItem } from './readingList.js'

test('groups saved issues into their individual reading statuses', () => {
  const sections = groupItemsByStatus([
    { id: 1, status: 'reading', comic_vine_volume_id: 10, volume_title_snapshot: 'Series A' },
    { id: 2, status: 'finished', comic_vine_volume_id: 10, volume_title_snapshot: 'Series A' },
    { id: 3, status: 'want_to_read', comic_vine_volume_id: null },
  ])

  assert.deepEqual(
    sections.map(({ label, issueCount, groups }) => ({
      label,
      issueCount,
      groupTitles: groups.map((group) => group.title),
      groupIssueCounts: groups.map((group) => group.items.length),
    })),
    [
      { label: 'Want to read', issueCount: 1, groupTitles: ['Ungrouped issues'], groupIssueCounts: [1] },
      { label: 'Currently reading', issueCount: 1, groupTitles: ['Series A'], groupIssueCounts: [1] },
      { label: 'Finished', issueCount: 1, groupTitles: ['Series A'], groupIssueCounts: [1] },
    ],
  )
})

test('removes only the matching saved issue', () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }]
  assert.deepEqual(removeListItem(items, { id: 2 }), [{ id: 1 }, { id: 3 }])
  assert.deepEqual(items, [{ id: 1 }, { id: 2 }, { id: 3 }])
})

test('replaces the matching saved issue and keeps the rest', () => {
  const items = [{ id: 1, status: 'reading' }, { id: 2, status: 'reading' }]
  assert.deepEqual(
    replaceListItem(items, { id: 2, status: 'finished' }),
    [{ id: 1, status: 'reading' }, { id: 2, status: 'finished' }],
  )
})

test('indexes saved items by Comic Vine issue id', async () => {
  const { indexByIssueId } = await import('./readingListApi.js')
  const index = indexByIssueId([{ id: 1, comic_vine_comic_id: 42 }, { id: 2, comic_vine_comic_id: '7' }])
  assert.equal(index.get('42').id, 1)
  assert.equal(index.get('7').id, 2)
  assert.equal(index.get('8'), undefined)
})

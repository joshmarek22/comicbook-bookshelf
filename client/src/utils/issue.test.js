import assert from 'node:assert/strict'
import test from 'node:test'
import { getIssueTitle, toReadingListEntry } from './issue.js'

test('uses the issue name when Comic Vine has one', () => {
  assert.equal(getIssueTitle({ name: 'The Night Gwen Stacy Died', issue_number: '121' }), 'The Night Gwen Stacy Died')
})

test('falls back to series and issue number', () => {
  assert.equal(getIssueTitle({ issue_number: '7', volume: { name: 'Ms. Marvel' } }), 'Ms. Marvel #7')
  assert.equal(getIssueTitle({ issue_number: '7' }, 'Saga'), 'Saga #7')
  assert.equal(getIssueTitle({}), 'Series')
})

test('builds a reading-list entry grouped under the series', () => {
  assert.deepEqual(
    toReadingListEntry({ id: 42, issue_number: '1', volume: { id: 9, name: 'Saga' } }, 'reading'),
    { comicVineComicId: 42, title: 'Saga #1', status: 'reading', volumeId: 9, volumeTitle: 'Saga' },
  )
})

test('leaves series fields out when the issue has no series', () => {
  assert.deepEqual(
    toReadingListEntry({ id: 42, name: 'One-shot' }, 'want_to_read'),
    { comicVineComicId: 42, title: 'One-shot', status: 'want_to_read' },
  )
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchVolumeWriters } from './volumeApi.js'

test('fetches writer credits for a batch of volume ids', async () => {
  const originalFetch = globalThis.fetch
  let requestUrl

  globalThis.fetch = async (url) => {
    requestUrl = url
    return new Response(JSON.stringify({
      results: [{ id: 1, writers: ['Writer One'] }],
    }))
  }

  try {
    assert.deepEqual(
      await fetchVolumeWriters([1, 2], new AbortController().signal),
      { results: [{ id: 1, writers: ['Writer One'] }] },
    )
    assert.equal(requestUrl, '/api/v1/comics/volumes/writers?ids=1%2C2')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('rejects an invalid writer response', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({ results: [null] }))

  try {
    await assert.rejects(
      fetchVolumeWriters([1], new AbortController().signal),
      { message: 'Unable to load writers' },
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})

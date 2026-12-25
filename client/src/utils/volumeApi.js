import { readJson } from './http.js'

export async function fetchVolumeWriters(ids, signal) {
  const params = new URLSearchParams({ ids: ids.join(',') })
  const response = await fetch(`/api/v1/comics/volumes/writers?${params}`, { signal })
  const payload = await readJson(response, 'Unable to load writers')

  if (!Array.isArray(payload.results) || payload.results.some((result) => (
    !result
    || !Number.isSafeInteger(result.id)
    || result.id < 1
    || !Array.isArray(result.writers)
    || result.writers.some((writer) => typeof writer !== 'string')
  ))) {
    throw new Error('Unable to load writers')
  }

  return payload
}

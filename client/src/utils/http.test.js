import assert from 'node:assert/strict'
import test from 'node:test'
import { readJson, SERVER_UNREACHABLE_MESSAGE } from './http.js'

test('returns parsed JSON for a successful response', async () => {
  const response = new Response(JSON.stringify({ id: 1 }), { status: 200 })
  assert.deepEqual(await readJson(response, 'Fallback'), { id: 1 })
})

test('uses the server error message when the response has one', async () => {
  const response = new Response(JSON.stringify({ error: 'Invalid email or password' }), { status: 401 })
  await assert.rejects(readJson(response, 'Fallback'), { message: 'Invalid email or password' })
})

test('explains an unreachable API instead of a JSON parse error', async () => {
  const response = new Response('', { status: 502 })
  await assert.rejects(readJson(response, 'Fallback'), { message: SERVER_UNREACHABLE_MESSAGE })
})

test('falls back when an error response has an empty body', async () => {
  const response = new Response('', { status: 500 })
  await assert.rejects(readJson(response, 'Unable to sign in'), { message: 'Unable to sign in' })
})

test('falls back when an error response is not JSON', async () => {
  const response = new Response('<html>oops</html>', { status: 500 })
  await assert.rejects(readJson(response, 'Unable to sign in'), { message: 'Unable to sign in' })
})

test('falls back when a successful response has no JSON body', async () => {
  const response = new Response('', { status: 200 })
  await assert.rejects(readJson(response, 'Unable to sign in'), { message: 'Unable to sign in' })
})

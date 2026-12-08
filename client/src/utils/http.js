export const SERVER_UNREACHABLE_MESSAGE =
  "We can't reach the server right now. Check that the API is running and try again."

// Reads a fetch response as JSON without crashing on empty or non-JSON bodies.
// The Vite proxy answers 502 with an empty body when the API isn't running,
// which used to surface as "Unexpected end of JSON input".
export async function readJson(response, fallbackMessage) {
  const text = await response.text()
  let payload = null

  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    if (response.status === 502 || response.status === 503 || response.status === 504) {
      throw new Error(SERVER_UNREACHABLE_MESSAGE)
    }
    throw new Error(payload?.error || fallbackMessage)
  }

  if (payload === null) throw new Error(fallbackMessage)
  return payload
}

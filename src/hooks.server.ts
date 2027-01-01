import type { Handle } from '@sveltejs/kit/hooks'

// No sign-in and no sessions: every visitor is the same example user. This
// only sets headers.

const SECURITY_HEADERS: Record<string, string> = {
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
}

const handle: Handle = async ({ event, resolve }) => {
  const response = await resolve(event)
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(name, value)
  }
  if (!response.headers.has('Cache-Control')) {
    // Pages carry live, shared data.
    response.headers.set('Cache-Control', 'no-store')
  }
  return response
}

export { handle }

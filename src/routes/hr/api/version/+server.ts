import type { RequestHandler } from './$types'

import { getData, getVersion } from '#lib/server/hr/state.ts'

// GET /hr/api/version: a number that changes whenever the data does. The
// browser polls it to pick up other visitors' changes.
const GET: RequestHandler = () => {
  getData()
  return Response.json(
    { version: getVersion() },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export { GET }

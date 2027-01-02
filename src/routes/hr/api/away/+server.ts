import type { RequestHandler } from './$types'

import { listWhoIsAway } from '#lib/server/hr/api.ts'
import { asUser, queryInput } from '#lib/server/hr/http.ts'

// GET /hr/api/away?from=&to=&siteId=
const GET: RequestHandler = ({ url }) =>
  asUser((data, user) => listWhoIsAway(data, user, queryInput(url)))

export { GET }

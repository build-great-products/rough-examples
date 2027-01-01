import type { RequestHandler } from './$types'

import { listDeals } from '#lib/server/crm/api.ts'
import { asUser, queryInput } from '#lib/server/crm/http.ts'

// GET /crm/api/deals?stage=&ownerId=&closingBefore=
const GET: RequestHandler = ({ url }) =>
  asUser((data, user) => listDeals(data, user, queryInput(url)))

export { GET }

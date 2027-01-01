import type { RequestHandler } from './$types'

import { pipelineTotals } from '#lib/server/crm/api.ts'
import { asUser, queryInput } from '#lib/server/crm/http.ts'

// GET /crm/api/pipeline?ownerId=: count and value per stage.
const GET: RequestHandler = ({ url }) =>
  asUser((data, user) => pipelineTotals(data, user, queryInput(url)))

export { GET }

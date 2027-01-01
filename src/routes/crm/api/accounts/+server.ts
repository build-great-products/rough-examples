import type { RequestHandler } from './$types'

import { listAccounts } from '#lib/server/crm/api.ts'
import { asUser, queryInput } from '#lib/server/crm/http.ts'

// GET /crm/api/accounts?ownerId=&industry=
const GET: RequestHandler = ({ url }) =>
  asUser((data, user) => listAccounts(data, user, queryInput(url)))

export { GET }

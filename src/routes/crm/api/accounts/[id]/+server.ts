import type { RequestHandler } from './$types'

import { getAccount } from '#lib/server/crm/api.ts'
import { asUser } from '#lib/server/crm/http.ts'

// GET /crm/api/accounts/<id>: the account, contacts, open deals and notes.
const GET: RequestHandler = ({ params }) =>
  asUser((data, user) => getAccount(data, user, params.id))

export { GET }

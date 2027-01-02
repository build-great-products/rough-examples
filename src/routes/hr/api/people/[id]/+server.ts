import type { RequestHandler } from './$types'

import { getEmployee } from '#lib/server/hr/api.ts'
import { asUser } from '#lib/server/hr/http.ts'

// GET /hr/api/people/<id>
const GET: RequestHandler = ({ params }) =>
  asUser((data, user) => getEmployee(data, user, params.id))

export { GET }

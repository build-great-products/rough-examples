import type { RequestHandler } from './$types'

import { approveLeave } from '#lib/server/hr/api.ts'
import { changeAsUser } from '#lib/server/hr/http.ts'

// POST /hr/api/leave/<id>/approve
const POST: RequestHandler = ({ params }) =>
  changeAsUser((data, user) =>
    approveLeave(data, user, { requestId: params.id }),
  )

export { POST }

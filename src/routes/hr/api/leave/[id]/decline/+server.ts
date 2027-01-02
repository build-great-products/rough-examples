import type { RequestHandler } from './$types'

import { declineLeave } from '#lib/server/hr/api.ts'
import { changeAsUser, readJson } from '#lib/server/hr/http.ts'

// POST /hr/api/leave/<id>/decline { reason }
const POST: RequestHandler = async ({ params, request }) => {
  const input = await readJson(request)
  return changeAsUser((data, user) =>
    declineLeave(data, user, { ...(input as object), requestId: params.id }),
  )
}

export { POST }

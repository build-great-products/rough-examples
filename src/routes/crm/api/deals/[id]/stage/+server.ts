import type { RequestHandler } from './$types'

import { moveDealStage } from '#lib/server/crm/api.ts'
import { changeAsUser, readJson } from '#lib/server/crm/http.ts'

// POST /crm/api/deals/<id>/stage { stage }
const POST: RequestHandler = async ({ params, request }) => {
  const input = await readJson(request)
  return changeAsUser((data, user) =>
    moveDealStage(data, user, { ...(input as object), dealId: params.id }),
  )
}

export { POST }

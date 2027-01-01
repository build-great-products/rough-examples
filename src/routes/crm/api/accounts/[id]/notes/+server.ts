import type { RequestHandler } from './$types'

import { addNote } from '#lib/server/crm/api.ts'
import { changeAsUser, readJson } from '#lib/server/crm/http.ts'

// POST /crm/api/accounts/<id>/notes { body }
const POST: RequestHandler = async ({ params, request }) => {
  const input = await readJson(request)
  return changeAsUser((data, user) =>
    addNote(data, user, { ...(input as object), accountId: params.id }),
  )
}

export { POST }

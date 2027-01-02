import type { RequestHandler } from './$types'

import { addShift } from '#lib/server/hr/api.ts'
import { changeAsUser, readJson } from '#lib/server/hr/http.ts'

// POST /hr/api/shifts { date, startTime, endTime, breakMinutes }: the app's
// own timesheet form. No capability calls this.
const POST: RequestHandler = async ({ request }) => {
  const input = await readJson(request)
  return changeAsUser((data, user) => addShift(data, user, input))
}

export { POST }

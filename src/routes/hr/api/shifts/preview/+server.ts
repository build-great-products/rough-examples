import type { RequestHandler } from './$types'

import { previewShift } from '#lib/server/hr/api.ts'
import { asUser, queryInput } from '#lib/server/hr/http.ts'

// GET /hr/api/shifts/preview?date=&startTime=&endTime=&breakMinutes=: what
// the server works out from the timesheet form so far, for watchDraftShift.
const GET: RequestHandler = ({ url }) =>
  asUser((data, user) => previewShift(data, user, queryInput(url)))

export { GET }

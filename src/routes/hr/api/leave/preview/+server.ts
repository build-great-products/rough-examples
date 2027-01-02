import type { RequestHandler } from './$types'

import { previewLeave } from '#lib/server/hr/api.ts'
import { asUser, queryInput } from '#lib/server/hr/http.ts'

// GET /hr/api/leave/preview?leaveType=&startDate=&endDate=: what the server
// works out from the leave form so far, for watchDraftLeaveRequest.
const GET: RequestHandler = ({ url }) =>
  asUser((data, user) => previewLeave(data, user, queryInput(url)))

export { GET }

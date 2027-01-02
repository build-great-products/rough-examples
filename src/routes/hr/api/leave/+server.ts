import type { RequestHandler } from './$types'

import { listLeaveRequests, submitLeave } from '#lib/server/hr/api.ts'
import {
  asUser,
  changeAsUser,
  queryInput,
  readJson,
} from '#lib/server/hr/http.ts'

// GET /hr/api/leave?status=&employeeId=&from=&to=
const GET: RequestHandler = ({ url }) =>
  asUser((data, user) => listLeaveRequests(data, user, queryInput(url)))

// POST /hr/api/leave { leaveType, startDate, endDate, note }: the app's own
// leave form. No capability calls this.
const POST: RequestHandler = async ({ request }) => {
  const input = await readJson(request)
  return changeAsUser((data, user) => submitLeave(data, user, input))
}

export { GET, POST }

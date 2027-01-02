import type { PageServerLoad } from './$types'

import { getEmployee, listLeaveRequests } from '#lib/server/hr/api.ts'
import { loadAs } from '#lib/server/hr/load.ts'

const load = (() => ({
  me: loadAs((data, user) => getEmployee(data, user, user.id)),
  requests: loadAs((data, user) =>
    listLeaveRequests(data, user, { employeeId: 'me' }),
  ),
})) satisfies PageServerLoad

export { load }

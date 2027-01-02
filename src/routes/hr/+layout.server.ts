import type { LayoutServerLoad } from './$types'

import { getEnv } from '#lib/server/platform.ts'

import { getEmployee, listLeaveRequests } from '#lib/server/hr/api.ts'
import { loadAs } from '#lib/server/hr/load.ts'
import { publicRoughConfig } from '#lib/server/rough/identity.ts'

const load = (() => {
  const user = loadAs((data, user) => getEmployee(data, user, user.id))
  return {
    user: { id: user.id, name: user.name, jobTitle: user.jobTitle },
    // Requests waiting for this user's decision, for the nav badge.
    waiting: loadAs((data, user) =>
      listLeaveRequests(data, user, { status: 'pending' }),
    ).filter((request) => request.canDecide).length,
    rough: publicRoughConfig(getEnv(), 'hr'),
  }
}) satisfies LayoutServerLoad

export { load }

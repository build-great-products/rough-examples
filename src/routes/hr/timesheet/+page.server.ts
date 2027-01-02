import type { PageServerLoad } from './$types'

import { listMyShifts } from '#lib/server/hr/api.ts'
import { loadAs } from '#lib/server/hr/load.ts'
import { isoDate } from '#lib/server/hr/seed.ts'

const load = (() => {
  const today = isoDate(new Date())
  return {
    today,
    shifts: loadAs((data, user) => listMyShifts(data, user, today)),
  }
}) satisfies PageServerLoad

export { load }

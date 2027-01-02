import type { PageServerLoad } from './$types'

import { listPeople } from '#lib/server/hr/api.ts'
import { loadAs } from '#lib/server/hr/load.ts'

const load = (() => ({
  people: loadAs((data, user) => listPeople(data, user)),
})) satisfies PageServerLoad

export { load }

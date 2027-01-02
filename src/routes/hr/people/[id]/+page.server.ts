import type { PageServerLoad } from './$types'

import { getEmployee } from '#lib/server/hr/api.ts'
import { loadAs } from '#lib/server/hr/load.ts'

const load = (({ params }) => ({
  person: loadAs((data, user) => getEmployee(data, user, params.id)),
})) satisfies PageServerLoad

export { load }

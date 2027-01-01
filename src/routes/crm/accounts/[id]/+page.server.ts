import type { PageServerLoad } from './$types'

import { getAccount } from '#lib/server/crm/api.ts'
import { loadAs } from '#lib/server/crm/load.ts'

const load = (({ params }) => ({
  account: loadAs((data, user) => getAccount(data, user, params.id)),
})) satisfies PageServerLoad

export { load }

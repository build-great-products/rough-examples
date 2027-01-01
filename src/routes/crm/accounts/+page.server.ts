import type { PageServerLoad } from './$types'

import { listAccounts } from '#lib/server/crm/api.ts'
import { loadAs } from '#lib/server/crm/load.ts'

const load = (() => ({
  accounts: loadAs((data, user) => listAccounts(data, user, {})),
})) satisfies PageServerLoad

export { load }

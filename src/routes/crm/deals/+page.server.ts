import type { PageServerLoad } from './$types'

import { listDeals } from '#lib/server/crm/api.ts'
import { loadAs } from '#lib/server/crm/load.ts'

const load = (({ url }) => {
  const mine = url.searchParams.get('owner') === 'me'
  return {
    mine,
    deals: loadAs((data, user) =>
      listDeals(data, user, mine ? { ownerId: 'me' } : {}),
    ),
  }
}) satisfies PageServerLoad

export { load }

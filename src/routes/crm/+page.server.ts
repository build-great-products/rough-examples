import type { PageServerLoad } from './$types'

import { listDeals, pipelineTotals } from '#lib/server/crm/api.ts'
import { loadAs } from '#lib/server/crm/load.ts'
import { addDays, isoDate } from '#lib/server/crm/seed.ts'

import { isOpen } from '#lib/crm/schema.ts'

const load = (() => {
  const totals = loadAs((data, user) => pipelineTotals(data, user, {}))
  const closingSoon = loadAs((data, user) =>
    listDeals(data, user, {
      closingBefore: isoDate(addDays(new Date(), 30)),
    }),
  ).filter((deal) => isOpen(deal.stage))
  return { totals, closingSoon }
}) satisfies PageServerLoad

export { load }

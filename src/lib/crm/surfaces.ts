import type { RoughSurface } from '@roughapp/feature'
import {
  defineRoughSurface,
  Mutation,
  Query,
  Subscription,
} from '@roughapp/feature'

import type { CrmClient } from './client.ts'
import type { SurfaceKey } from './surface-info.ts'

import { createCapabilities } from './capabilities.ts'
import { ACCOUNT_PANEL, DASHBOARD_WIDGET, REPORTS } from './surface-info.ts'

// The CRM's three Surfaces, each with its own capability list. Browser
// only: the layout imports this module after the page loads, never during
// server rendering.
//
// - The account panel sits beside one account. Its Features get that
//   account from watchCurrentAccount and can make the two safe changes.
// - The dashboard widget is a small tile, so it gets a short, read-only
//   list: full-page reports don't belong there.
// - Reports is a full page, with every read and both changes.

const createCrmSurfaces = (
  client: CrmClient,
): Record<SurfaceKey, RoughSurface> => {
  const specs = createCapabilities(client)
  const listDeals = new Query(specs.listDeals)
  const listAccounts = new Query(specs.listAccounts)
  const getAccount = new Query(specs.getAccount)
  const watchPipelineTotals = new Subscription(specs.watchPipelineTotals)
  const watchCurrentAccount = new Subscription(specs.watchCurrentAccount)
  const moveDealStage = new Mutation(specs.moveDealStage)
  const addNote = new Mutation(specs.addNote)

  return {
    [ACCOUNT_PANEL.key]: defineRoughSurface({
      ...ACCOUNT_PANEL,
      toolList: [watchCurrentAccount, moveDealStage, addNote],
    }),
    [DASHBOARD_WIDGET.key]: defineRoughSurface({
      ...DASHBOARD_WIDGET,
      toolList: [watchPipelineTotals, listDeals],
    }),
    [REPORTS.key]: defineRoughSurface({
      ...REPORTS,
      toolList: [
        listDeals,
        listAccounts,
        getAccount,
        watchPipelineTotals,
        moveDealStage,
        addNote,
      ],
    }),
  }
}

export { createCrmSurfaces }

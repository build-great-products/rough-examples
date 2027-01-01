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
import {
  ACCOUNT_PAGE,
  ACCOUNT_PANEL,
  ACCOUNTS,
  DASHBOARD_WIDGET,
  DEALS,
  REPORTS,
} from './surface-info.ts'

// The CRM's six Surfaces, each with its own capability list. Browser
// only: the layout imports this module after the page loads, never during
// server rendering.
//
// - The account panel sits beside one account. Its Features get that
//   account from watchCurrentAccount and can make the two safe changes.
// - The account page is the main body beside the panel: the whole record,
//   with the account reads and adding a note.
// - Accounts is the account list: reads only, and openAccount so a row can
//   go to the account's page.
// - The dashboard widget is a small tile, so it gets a short, read-only
//   list: full-page reports don't belong there.
// - Deals is the deal board: the deal reads, moving a stage, openAccount.
// - Reports is a full page, with every read, both changes and openAccount.

const createCrmSurfaces = (
  client: CrmClient,
  openPage: (path: string) => Promise<void>,
): Record<SurfaceKey, RoughSurface> => {
  const specs = createCapabilities(client, openPage)
  const listDeals = new Query(specs.listDeals)
  const listAccounts = new Query(specs.listAccounts)
  const getAccount = new Query(specs.getAccount)
  const watchPipelineTotals = new Subscription(specs.watchPipelineTotals)
  const watchCurrentAccount = new Subscription(specs.watchCurrentAccount)
  const moveDealStage = new Mutation(specs.moveDealStage)
  const addNote = new Mutation(specs.addNote)
  const openAccount = new Mutation(specs.openAccount)

  return {
    [ACCOUNT_PANEL.key]: defineRoughSurface({
      ...ACCOUNT_PANEL,
      toolList: [watchCurrentAccount, moveDealStage, addNote],
    }),
    [ACCOUNT_PAGE.key]: defineRoughSurface({
      ...ACCOUNT_PAGE,
      toolList: [watchCurrentAccount, getAccount, listDeals, addNote],
    }),
    [ACCOUNTS.key]: defineRoughSurface({
      ...ACCOUNTS,
      toolList: [listAccounts, getAccount, listDeals, openAccount],
    }),
    [DASHBOARD_WIDGET.key]: defineRoughSurface({
      ...DASHBOARD_WIDGET,
      toolList: [watchPipelineTotals, listDeals],
    }),
    [DEALS.key]: defineRoughSurface({
      ...DEALS,
      toolList: [listDeals, watchPipelineTotals, moveDealStage, openAccount],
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
        openAccount,
      ],
    }),
  }
}

export { createCrmSurfaces }

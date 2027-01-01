import { describe, expect, test, vi } from 'vitest'

import type { CrmClient } from './client.ts'

import { createCapabilities } from './capabilities.ts'
import { createCrmClient } from './client.ts'
import {
  ACCOUNT_PAGE,
  ACCOUNT_PANEL,
  ACCOUNTS,
  DASHBOARD_WIDGET,
  DEALS,
  REPORTS,
} from './surface-info.ts'

const SURFACES = [
  ACCOUNT_PANEL,
  ACCOUNT_PAGE,
  ACCOUNTS,
  DASHBOARD_WIDGET,
  DEALS,
  REPORTS,
]

const capabilities = createCapabilities(createCrmClient(vi.fn()))

describe('capabilities', () => {
  test('every outputSample matches its output schema', () => {
    for (const capability of Object.values(capabilities)) {
      const parsed = capability.outputSchema.safeParse(capability.outputSample)
      expect(parsed.success, capability.id).toBe(true)
    }
  })

  test('ids are the ones Features are built against', () => {
    expect(Object.values(capabilities).map((c) => c.id)).toEqual([
      'listDeals',
      'listAccounts',
      'getAccount',
      'watchPipelineTotals',
      'watchCurrentAccount',
      'moveDealStage',
      'addNote',
      'openAccount',
    ])
  })

  test('each Surface has three suggested prompts and a stable key', () => {
    expect(SURFACES.map((s) => s.key)).toEqual([
      'crm-account-panel',
      'crm-account-page',
      'crm-accounts',
      'crm-dashboard-widget',
      'crm-deals',
      'crm-reports',
    ])
    for (const surface of SURFACES) {
      expect(surface.promptList).toHaveLength(3)
    }
  })

  test('the samples have deals closing within 30 days of today', () => {
    const soon = new Date(Date.now() + 30 * 86_400_000)
      .toISOString()
      .slice(0, 10)
    const today = new Date().toISOString().slice(0, 10)
    const closing = capabilities.listDeals.outputSample.filter(
      (deal) =>
        deal.expectedCloseDate >= today && deal.expectedCloseDate <= soon,
    )
    expect(closing.length).toBeGreaterThanOrEqual(2)
  })

  test('openAccount checks the account, then opens its page', async () => {
    const openPage = vi.fn(async () => {})
    const client = {
      getAccount: async (id: string) => ({ id, name: 'Tidepool' }),
    } as unknown as CrmClient
    const result = await createCapabilities(
      client,
      openPage,
    ).openAccount.implementation({ accountId: 'acc_1' })
    expect(result).toEqual({ id: 'acc_1', name: 'Tidepool' })
    expect(openPage).toHaveBeenCalledWith('/crm/accounts/acc_1')
  })

  test('openAccount opens nothing when the account is refused', async () => {
    const openPage = vi.fn(async () => {})
    const client = {
      getAccount: async () => {
        throw new Error('Account not found')
      },
    } as unknown as CrmClient
    await expect(
      createCapabilities(client, openPage).openAccount.implementation({
        accountId: 'acc_x',
      }),
    ).rejects.toThrow('Account not found')
    expect(openPage).not.toHaveBeenCalled()
  })

  test('getAccount gives a Feature contacts without email or phone', async () => {
    const client = {
      getAccount: async () => ({
        id: 'acc_1',
        name: 'A',
        industry: 'Retail',
        city: 'X',
        ownerId: 'u',
        ownerName: 'U',
        lastActivityAt: null,
        contacts: [
          {
            id: 'c',
            name: 'C',
            title: 'Owner',
            email: 'c@a.example',
            phone: '1',
          },
        ],
        openDeals: [],
        recentNotes: [],
      }),
    } as unknown as CrmClient
    const account = await createCapabilities(client).getAccount.implementation({
      accountId: 'acc_1',
    })
    expect(account.contacts).toEqual([{ id: 'c', name: 'C', title: 'Owner' }])
  })

  test('watchCurrentAccount follows the open account, and null for none', async () => {
    const real = createCrmClient(vi.fn())
    const client: CrmClient = {
      ...real,
      onChange: () => () => {},
      getAccount: async (id) =>
        ({ id, contacts: [] }) as unknown as Awaited<
          ReturnType<CrmClient['getAccount']>
        >,
    }
    const emitted: unknown[] = []
    const stop = await createCapabilities(
      client,
    ).watchCurrentAccount.implementation((value) => emitted.push(value), {})
    expect(emitted).toEqual([null])
    client.currentAccountId.set('acc_1')
    await vi.waitFor(() => expect(emitted).toHaveLength(2))
    expect(emitted[1]).toMatchObject({ id: 'acc_1' })
    stop()
  })
})

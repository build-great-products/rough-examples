import { describe, expect, test, vi } from 'vitest'

import type { CrmClient } from './client.ts'

import { createCapabilities } from './capabilities.ts'
import { createCrmClient } from './client.ts'
import { ACCOUNT_PANEL, DASHBOARD_WIDGET, REPORTS } from './surface-info.ts'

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
    ])
  })

  test('each Surface has three suggested prompts and a stable key', () => {
    expect(
      [ACCOUNT_PANEL, DASHBOARD_WIDGET, REPORTS].map((s) => s.key),
    ).toEqual(['crm-account-panel', 'crm-dashboard-widget', 'crm-reports'])
    for (const surface of [ACCOUNT_PANEL, DASHBOARD_WIDGET, REPORTS]) {
      expect(surface.promptList).toHaveLength(3)
    }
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

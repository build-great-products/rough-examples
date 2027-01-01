import { describe, expect, test } from 'vitest'

import type { User } from '#lib/crm/schema.ts'

import {
  addNote,
  getAccount,
  listAccounts,
  listDeals,
  moveDealStage,
  NOTES_PER_ACCOUNT,
  pipelineTotals,
  userFor,
} from './api.ts'
import { seedFor } from './seed.ts'

const NOW = new Date('2027-03-01T12:00:00.000Z')
const fresh = () => seedFor(NOW)

const MAYA: User = { id: 'usr_maya', name: 'Maya Okafor', role: 'rep' }
const PRIYA: User = { id: 'usr_priya', name: 'Priya Raman', role: 'manager' }
const JO: User = { id: 'usr_jo', name: 'Jo Bennett', role: 'viewer' }

const value = <T>(result: { ok: true; value: T } | { ok: false }) => {
  if (!result.ok) {
    throw new Error('expected ok')
  }
  return result.value
}

describe('who is asking', () => {
  test('an unknown user is refused before anything is read', () => {
    expect(userFor(fresh(), 'usr_nobody')).toMatchObject({
      ok: false,
      status: 401,
    })
    expect(value(userFor(fresh(), 'usr_maya')).role).toBe('rep')
  })
})

describe('moveDealStage', () => {
  test('a rep can move their own deal, and it resets days in stage', () => {
    const data = fresh()
    const moved = value(
      moveDealStage(
        data,
        MAYA,
        { dealId: 'deal_01', stage: 'negotiation' },
        NOW,
      ),
    )
    expect(moved).toMatchObject({ stage: 'negotiation', daysInStage: 0 })
    expect(data.deals.find((deal) => deal.id === 'deal_01')?.stage).toBe(
      'negotiation',
    )
  })

  test("a rep cannot move someone else's deal, even with valid ids", () => {
    const data = fresh()
    const result = moveDealStage(data, MAYA, {
      dealId: 'deal_08',
      stage: 'won',
    })
    expect(result).toEqual({
      ok: false,
      status: 403,
      error:
        'Only Theo Lindqvist (the owner) or a sales manager can move this deal.',
    })
    expect(data.deals.find((deal) => deal.id === 'deal_08')?.stage).toBe(
      'negotiation',
    )
  })

  test('a manager can move any deal', () => {
    const result = moveDealStage(fresh(), PRIYA, {
      dealId: 'deal_08',
      stage: 'won',
    })
    expect(value(result).stage).toBe('won')
  })

  test('a viewer cannot move any deal', () => {
    const result = moveDealStage(fresh(), JO, {
      dealId: 'deal_01',
      stage: 'won',
    })
    expect(result).toMatchObject({ ok: false, status: 403 })
  })

  test('refuses unknown deals and stages', () => {
    expect(
      moveDealStage(fresh(), MAYA, { dealId: 'deal_99', stage: 'won' }),
    ).toMatchObject({ status: 404 })
    expect(
      moveDealStage(fresh(), MAYA, { dealId: 'deal_01', stage: 'closed' }),
    ).toMatchObject({ status: 400 })
  })
})

describe('addNote', () => {
  test('adds a note as the signed-in user', () => {
    const data = fresh()
    const note = value(
      addNote(
        data,
        MAYA,
        { accountId: 'acc_juniper', body: '  Called.  ' },
        NOW,
      ),
    )
    expect(note).toMatchObject({ authorName: 'Maya Okafor', body: 'Called.' })
    const account = value(getAccount(data, MAYA, 'acc_juniper', NOW))
    expect(account.recentNotes[0]?.id).toBe(note.id)
  })

  test('a viewer cannot add notes', () => {
    const data = fresh()
    const before = data.notes.length
    expect(
      addNote(data, JO, { accountId: 'acc_juniper', body: 'Hi' }),
    ).toMatchObject({ ok: false, status: 403 })
    expect(data.notes).toHaveLength(before)
  })

  test('refuses empty or long notes and unknown accounts', () => {
    expect(
      addNote(fresh(), MAYA, { accountId: 'acc_juniper', body: '   ' }),
    ).toMatchObject({ status: 400 })
    expect(
      addNote(fresh(), MAYA, {
        accountId: 'acc_juniper',
        body: 'x'.repeat(1001),
      }),
    ).toMatchObject({ status: 400 })
    expect(
      addNote(fresh(), MAYA, { accountId: 'acc_nope', body: 'Hi' }),
    ).toMatchObject({ status: 404 })
  })

  test('keeps each account under its cap', () => {
    const data = fresh()
    for (let index = 0; index < NOTES_PER_ACCOUNT + 5; index += 1) {
      addNote(
        data,
        MAYA,
        { accountId: 'acc_tidepool', body: `Note ${index}` },
        new Date(NOW.getTime() + index * 1000),
      )
    }
    expect(
      data.notes.filter((note) => note.accountId === 'acc_tidepool'),
    ).toHaveLength(NOTES_PER_ACCOUNT)
  })
})

describe('reads', () => {
  test('listDeals filters by stage, "me" and close date', () => {
    const data = fresh()
    const mine = value(listDeals(data, MAYA, { ownerId: 'me' }, NOW))
    expect(mine.length).toBeGreaterThan(0)
    expect(mine.every((deal) => deal.ownerId === 'usr_maya')).toBe(true)
    expect(mine.every((deal) => deal.canEdit)).toBe(true)

    const others = value(listDeals(data, MAYA, { ownerId: 'usr_theo' }, NOW))
    expect(others.every((deal) => !deal.canEdit)).toBe(true)

    const soon = value(
      listDeals(
        data,
        MAYA,
        { stage: 'negotiation', closingBefore: '2027-03-10' },
        NOW,
      ),
    )
    expect(soon.map((deal) => deal.id)).toEqual(['deal_02', 'deal_08'])
    expect(listDeals(data, MAYA, { closingBefore: 'soon' })).toMatchObject({
      status: 400,
    })
  })

  test('daysInStage is worked out on the server', () => {
    const deals = value(listDeals(fresh(), MAYA, {}, NOW))
    expect(deals.find((deal) => deal.id === 'deal_12')?.daysInStage).toBe(41)
  })

  test('listAccounts counts open deals and finds the last note', () => {
    const accounts = value(
      listAccounts(fresh(), MAYA, { industry: 'education' }),
    )
    expect(accounts.map((account) => account.name)).toEqual([
      'Pebblestone Music Lessons',
      'Tidepool Swim Schools',
    ])
    const tidepool = accounts[1]
    expect(tidepool).toMatchObject({ openDealCount: 2, openDealValue: 28800 })
    expect(tidepool?.lastActivityAt).toBe('2027-02-28T12:00:00.000Z')
  })

  test('pipelineTotals has every stage, in order', () => {
    const totals = value(pipelineTotals(fresh(), MAYA, { ownerId: 'me' }))
    expect(totals.map((total) => total.stage)).toEqual([
      'lead',
      'qualified',
      'proposal',
      'negotiation',
      'won',
      'lost',
    ])
    expect(totals.find((total) => total.stage === 'won')).toEqual({
      stage: 'won',
      count: 1,
      value: 9000,
    })
  })

  test('getAccount joins contacts, open deals and notes', () => {
    const account = value(getAccount(fresh(), MAYA, 'acc_tidepool', NOW))
    expect(account.contacts).toHaveLength(2)
    expect(account.openDeals.map((deal) => deal.id)).toEqual([
      'deal_02',
      'deal_03',
    ])
    expect(getAccount(fresh(), MAYA, 'acc_nope')).toMatchObject({ status: 404 })
  })
})

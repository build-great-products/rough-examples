import type {
  AccountDetails,
  AccountSummary,
  Deal,
  Note,
  Stage,
  StageTotal,
  User,
} from '#lib/crm/schema.ts'
import type { Data, StoredDeal } from './seed.ts'

import {
  AddNoteInput,
  isOpen,
  ListAccountsInput,
  ListDealsInput,
  MoveDealStageInput,
  PipelineInput,
  STAGES,
} from '#lib/crm/schema.ts'

import { isoDate } from './seed.ts'

// The CRM's API as plain functions over the data and the signed-in user, so
// the permission checks test without a server. The HTTP routes, the pages'
// load functions and, through those routes, every Rough capability call
// these. Each one checks the user first: a Surface's capability list is not
// an authorization check, and neither is a schema.

type Result<T> =
  | { ok: true; value: T }
  | { ok: false; status: 400 | 401 | 403 | 404 | 429; error: string }

const fail = (
  status: 400 | 401 | 403 | 404 | 429,
  error: string,
): Result<never> => ({ ok: false, status, error })

// Every account keeps at most this many notes (the oldest go), and the
// store at most NOTES_TOTAL, since anyone on the internet can add them.
const NOTES_PER_ACCOUNT = 20
const NOTES_TOTAL = 200

const userFor = (data: Data, userId: string | undefined): Result<User> => {
  const user = data.users.find((entry) => entry.id === userId)
  return user === undefined
    ? fail(401, 'Sign in to use the CRM.')
    : { ok: true, value: user }
}

// Owners and managers may move a deal. Viewers may only read.
const canEditDeal = (user: User, deal: StoredDeal): boolean =>
  user.role === 'manager' || (user.role === 'rep' && deal.ownerId === user.id)

const canAddNote = (user: User): boolean => user.role !== 'viewer'

const parse = <T>(
  schema: { safeParse: (input: unknown) => { success: boolean; data?: T } },
  input: unknown,
): T | undefined => {
  const parsed = schema.safeParse(input)
  return parsed.success ? parsed.data : undefined
}

const nameOf = (data: Data, userId: string): string =>
  data.users.find((user) => user.id === userId)?.name ?? 'Former user'

const resolveOwner = (user: User, ownerId: string | undefined) =>
  ownerId === 'me' ? user.id : ownerId

const daysBetween = (from: string, to: string): number =>
  Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000))

const toDeal = (data: Data, user: User, deal: StoredDeal, today: string) => ({
  id: deal.id,
  name: deal.name,
  accountId: deal.accountId,
  accountName:
    data.accounts.find((account) => account.id === deal.accountId)?.name ?? '',
  amount: deal.amount,
  stage: deal.stage,
  ownerId: deal.ownerId,
  ownerName: nameOf(data, deal.ownerId),
  expectedCloseDate: deal.expectedCloseDate,
  daysInStage: daysBetween(deal.stageEnteredAt, today),
  canEdit: canEditDeal(user, deal),
})

const toNote = (data: Data, note: Data['notes'][number]): Note => ({
  id: note.id,
  authorName: nameOf(data, note.authorId),
  body: note.body,
  createdAt: note.createdAt,
})

const byCloseDate = (a: Deal, b: Deal) =>
  a.expectedCloseDate.localeCompare(b.expectedCloseDate)

const listDeals = (
  data: Data,
  user: User,
  input: unknown,
  now: Date = new Date(),
): Result<Deal[]> => {
  const filter = parse<ListDealsInput>(ListDealsInput, input)
  if (filter === undefined) {
    return fail(400, 'Those deal filters are not valid.')
  }
  const ownerId = resolveOwner(user, filter.ownerId)
  const today = isoDate(now)
  const deals = data.deals
    .filter(
      (deal) =>
        (filter.stage === undefined || deal.stage === filter.stage) &&
        (ownerId === undefined || deal.ownerId === ownerId) &&
        (filter.closingBefore === undefined ||
          deal.expectedCloseDate <= filter.closingBefore),
    )
    .map((deal) => toDeal(data, user, deal, today))
    .sort(byCloseDate)
  return { ok: true, value: deals }
}

const lastActivity = (data: Data, accountId: string): string | null =>
  data.notes
    .filter((note) => note.accountId === accountId)
    .map((note) => note.createdAt)
    .sort()
    .at(-1) ?? null

const listAccounts = (
  data: Data,
  user: User,
  input: unknown,
): Result<AccountSummary[]> => {
  const filter = parse<ListAccountsInput>(ListAccountsInput, input)
  if (filter === undefined) {
    return fail(400, 'Those account filters are not valid.')
  }
  const ownerId = resolveOwner(user, filter.ownerId)
  const industry = filter.industry?.toLowerCase()
  const accounts = data.accounts
    .filter(
      (account) =>
        (ownerId === undefined || account.ownerId === ownerId) &&
        (industry === undefined || account.industry.toLowerCase() === industry),
    )
    .map((account) => {
      const open = data.deals.filter(
        (deal) => deal.accountId === account.id && isOpen(deal.stage),
      )
      return {
        id: account.id,
        name: account.name,
        industry: account.industry,
        city: account.city,
        ownerId: account.ownerId,
        ownerName: nameOf(data, account.ownerId),
        openDealCount: open.length,
        openDealValue: open.reduce((sum, deal) => sum + deal.amount, 0),
        lastActivityAt: lastActivity(data, account.id),
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
  return { ok: true, value: accounts }
}

// One read that joins what an account page needs: the account, its
// contacts, its open deals and its newest notes.
const getAccount = (
  data: Data,
  user: User,
  accountId: string,
  now: Date = new Date(),
): Result<AccountDetails> => {
  const account = data.accounts.find((entry) => entry.id === accountId)
  if (account === undefined) {
    return fail(404, 'There is no account with that id.')
  }
  const today = isoDate(now)
  return {
    ok: true,
    value: {
      id: account.id,
      name: account.name,
      industry: account.industry,
      city: account.city,
      ownerId: account.ownerId,
      ownerName: nameOf(data, account.ownerId),
      lastActivityAt: lastActivity(data, account.id),
      contacts: account.contacts.map((entry) => ({ ...entry })),
      openDeals: data.deals
        .filter((deal) => deal.accountId === account.id && isOpen(deal.stage))
        .map((deal) => toDeal(data, user, deal, today))
        .sort(byCloseDate),
      recentNotes: data.notes
        .filter((note) => note.accountId === account.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5)
        .map((note) => toNote(data, note)),
    },
  }
}

const pipelineTotals = (
  data: Data,
  user: User,
  input: unknown,
): Result<StageTotal[]> => {
  const filter = parse<PipelineInput>(PipelineInput, input)
  if (filter === undefined) {
    return fail(400, 'That owner filter is not valid.')
  }
  const ownerId = resolveOwner(user, filter.ownerId)
  const deals = data.deals.filter(
    (deal) => ownerId === undefined || deal.ownerId === ownerId,
  )
  return {
    ok: true,
    value: STAGES.map((stage: Stage) => {
      const inStage = deals.filter((deal) => deal.stage === stage)
      return {
        stage,
        count: inStage.length,
        value: inStage.reduce((sum, deal) => sum + deal.amount, 0),
      }
    }),
  }
}

const moveDealStage = (
  data: Data,
  user: User,
  input: unknown,
  now: Date = new Date(),
): Result<Deal> => {
  const change = parse<MoveDealStageInput>(MoveDealStageInput, input)
  if (change === undefined) {
    return fail(400, 'Give a deal id and one of the stages.')
  }
  const deal = data.deals.find((entry) => entry.id === change.dealId)
  if (deal === undefined) {
    return fail(404, 'There is no deal with that id.')
  }
  // Two valid ids are not proof of permission: check this user may move
  // this deal.
  if (!canEditDeal(user, deal)) {
    return fail(
      403,
      `Only ${nameOf(data, deal.ownerId)} (the owner) or a sales manager can move this deal.`,
    )
  }
  if (deal.stage !== change.stage) {
    deal.stage = change.stage
    deal.stageEnteredAt = isoDate(now)
  }
  return { ok: true, value: toDeal(data, user, deal, isoDate(now)) }
}

const addNote = (
  data: Data,
  user: User,
  input: unknown,
  now: Date = new Date(),
): Result<Note> => {
  const note = parse<AddNoteInput>(AddNoteInput, input)
  if (note === undefined) {
    return fail(400, 'A note needs an account id and 1 to 1000 characters.')
  }
  if (!canAddNote(user)) {
    return fail(403, 'Viewers can read accounts but not add notes.')
  }
  if (!data.accounts.some((account) => account.id === note.accountId)) {
    return fail(404, 'There is no account with that id.')
  }
  const created = {
    id: `note_${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    accountId: note.accountId,
    authorId: user.id,
    body: note.body,
    createdAt: now.toISOString(),
  }
  data.notes.push(created)
  // Keep the caps: drop this account's oldest notes, then the oldest overall.
  const mine = data.notes
    .filter((entry) => entry.accountId === note.accountId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const drop = new Set(
    mine.slice(0, Math.max(0, mine.length - NOTES_PER_ACCOUNT)),
  )
  data.notes = data.notes.filter((entry) => !drop.has(entry))
  if (data.notes.length > NOTES_TOTAL) {
    data.notes.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    data.notes = data.notes.slice(data.notes.length - NOTES_TOTAL)
  }
  return { ok: true, value: toNote(data, created) }
}

export type { Result }

export {
  addNote,
  canEditDeal,
  getAccount,
  listAccounts,
  listDeals,
  moveDealStage,
  NOTES_PER_ACCOUNT,
  pipelineTotals,
  userFor,
}

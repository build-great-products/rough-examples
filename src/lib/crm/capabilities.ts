import { z } from 'zod'

import type { CrmClient } from './client.ts'
import type { Account, AccountDetails, Deal, StageTotal } from './schema.ts'

import {
  AccountIdInput,
  AccountSchema,
  AccountSummarySchema,
  AddNoteInput,
  DealSchema,
  ListAccountsInput,
  ListDealsInput,
  MoveDealStageInput,
  NoteSchema,
  OpenedAccountSchema,
  PipelineInput,
  StageTotalSchema,
} from './schema.ts'

// The CRM's Rough capabilities, as plain definitions over the browser
// client. surfaces.ts wraps each in the SDK's Query, Mutation or
// Subscription class; keeping them apart lets them test in Node, where the
// SDK can't load. CAPABILITIES.md explains each choice.
//
// Ids and result shapes are a contract once Features use them: add new
// capabilities rather than change these.

type Spec<Kind, Input extends z.ZodType, Output extends z.ZodType, Impl> = {
  kind: Kind
  id: string
  name: string
  description: string
  inputSchema: Input
  outputSchema: Output
  outputSample: z.output<Output>
  implementation: Impl
}

type QuerySpec<I extends z.ZodType, O extends z.ZodType> = Spec<
  'query' | 'mutation',
  I,
  O,
  (input: z.output<I>) => Promise<z.input<O>>
>

type SubscriptionSpec<I extends z.ZodType, O extends z.ZodType> = Spec<
  'subscription',
  I,
  O,
  (emit: (value: z.input<O>) => void, input: z.output<I>) => Promise<() => void>
>

// The app's own page shows contact emails and phones; a Feature gets
// names and titles only.
const forFeature = (account: AccountDetails): Account => ({
  ...account,
  contacts: account.contacts.map(({ id, name, title }) => ({
    id,
    name,
    title,
  })),
})

// Emits a value from `load` now and whenever `sources` say it may have
// changed, skipping repeats and answers that arrive out of order.
const follow = async <T>(
  sources: ((listener: () => void) => () => void)[],
  load: () => Promise<T>,
  emit: (value: T) => void,
): Promise<() => void> => {
  let latest = 0
  let last: string | undefined
  const update = async () => {
    latest += 1
    const mine = latest
    try {
      const value = await load()
      const json = JSON.stringify(value)
      if (mine === latest && json !== last) {
        last = json
        emit(value)
      }
    } catch (error) {
      console.warn('Could not update a Rough subscription', error)
    }
  }
  const stops = sources.map((subscribe) => subscribe(() => void update()))
  await update()
  return () => {
    for (const stop of stops) {
      stop()
    }
  }
}

// A date this many days from now (YYYY-MM-DD). Samples are built when the
// page loads, so deals "closing soon" stay soon whenever a Feature is
// previewed or its screenshot taken.
const inDays = (days: number): string =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)

// Made-up records for Builder previews and Feature screenshots. Enough
// variety to design against: every open stage, a deal the user can't move,
// one stuck for weeks, two closing within 30 days.
const SAMPLE_DEALS: Deal[] = [
  {
    id: 'deal_s7',
    name: 'Court booking app',
    accountId: 'acc_s4',
    accountName: 'Kestrel Court Tennis',
    amount: 12600,
    stage: 'negotiation',
    ownerId: 'usr_s1',
    ownerName: 'Robin Vale',
    expectedCloseDate: inDays(6),
    daysInStage: 9,
    canEdit: true,
  },
  {
    id: 'deal_s8',
    name: 'Coaching sessions',
    accountId: 'acc_s4',
    accountName: 'Kestrel Court Tennis',
    amount: 7800,
    stage: 'proposal',
    ownerId: 'usr_s2',
    ownerName: 'Casey Ford',
    expectedCloseDate: inDays(19),
    daysInStage: 5,
    canEdit: false,
  },
  {
    id: 'deal_s1',
    name: 'Front desk rollout',
    accountId: 'acc_s1',
    accountName: 'Alder Street Dance',
    amount: 18000,
    stage: 'negotiation',
    ownerId: 'usr_s1',
    ownerName: 'Robin Vale',
    expectedCloseDate: '2027-03-06',
    daysInStage: 4,
    canEdit: true,
  },
  {
    id: 'deal_s2',
    name: 'Online bookings',
    accountId: 'acc_s2',
    accountName: 'Moss Lane Barbers',
    amount: 5400,
    stage: 'proposal',
    ownerId: 'usr_s2',
    ownerName: 'Casey Ford',
    expectedCloseDate: '2027-03-20',
    daysInStage: 34,
    canEdit: false,
  },
  {
    id: 'deal_s3',
    name: 'Memberships',
    accountId: 'acc_s1',
    accountName: 'Alder Street Dance',
    amount: 9600,
    stage: 'qualified',
    ownerId: 'usr_s1',
    ownerName: 'Robin Vale',
    expectedCloseDate: '2027-04-15',
    daysInStage: 12,
    canEdit: true,
  },
  {
    id: 'deal_s4',
    name: 'Two more shops',
    accountId: 'acc_s2',
    accountName: 'Moss Lane Barbers',
    amount: 27000,
    stage: 'lead',
    ownerId: 'usr_s2',
    ownerName: 'Casey Ford',
    expectedCloseDate: '2027-05-30',
    daysInStage: 2,
    canEdit: false,
  },
  {
    id: 'deal_s5',
    name: 'Gift cards',
    accountId: 'acc_s3',
    accountName: 'Brightwater Pools',
    amount: 3000,
    stage: 'won',
    ownerId: 'usr_s1',
    ownerName: 'Robin Vale',
    expectedCloseDate: '2027-02-10',
    daysInStage: 7,
    canEdit: true,
  },
  {
    id: 'deal_s6',
    name: 'Waitlist',
    accountId: 'acc_s2',
    accountName: 'Moss Lane Barbers',
    amount: 2400,
    stage: 'lost',
    ownerId: 'usr_s2',
    ownerName: 'Casey Ford',
    expectedCloseDate: '2027-01-28',
    daysInStage: 20,
    canEdit: false,
  },
]

const SAMPLE_ACCOUNT: Account = {
  id: 'acc_s1',
  name: 'Alder Street Dance',
  industry: 'Fitness',
  city: 'Tacoma',
  ownerId: 'usr_s1',
  ownerName: 'Robin Vale',
  lastActivityAt: '2027-02-24T15:30:00.000Z',
  contacts: [
    { id: 'con_s1', name: 'Noor Haddad', title: 'Studio director' },
    { id: 'con_s2', name: 'Eli Brooks', title: 'Office manager' },
  ],
  openDeals: SAMPLE_DEALS.filter((deal) => deal.accountId === 'acc_s1'),
  recentNotes: [
    {
      id: 'note_s1',
      authorName: 'Robin Vale',
      body: 'Noor wants to start before the spring term. Sent the order form.',
      createdAt: '2027-02-24T15:30:00.000Z',
    },
    {
      id: 'note_s2',
      authorName: 'Casey Ford',
      body: 'Eli asked whether parents can pay by card at sign-up. Yes.',
      createdAt: '2027-02-11T10:05:00.000Z',
    },
  ],
}

const SAMPLE_TOTALS: StageTotal[] = [
  { stage: 'lead', count: 4, value: 41000 },
  { stage: 'qualified', count: 3, value: 26400 },
  { stage: 'proposal', count: 5, value: 68200 },
  { stage: 'negotiation', count: 2, value: 45000 },
  { stage: 'won', count: 6, value: 52800 },
  { stage: 'lost', count: 3, value: 14100 },
]

// `openPage` takes the app to one of its own pages. A Feature runs in a
// sandboxed iframe that can't navigate the app's tab, so openAccount asks
// the app to do it; the layout passes SvelteKit's goto().
const createCapabilities = (
  client: CrmClient,
  openPage: (path: string) => Promise<void> = async () => {},
) => {
  const listDeals: QuerySpec<
    typeof ListDealsInput,
    z.ZodArray<typeof DealSchema>
  > = {
    kind: 'query',
    id: 'listDeals',
    name: 'List deals',
    description:
      'Deals with their account, amount, stage, owner, expected close date and days in the current stage, soonest close first. Filter by stage, by owner (use "me" for the signed-in user) and by close date. Open stages are lead, qualified, proposal and negotiation. canEdit says whether the user may move the deal.',
    inputSchema: ListDealsInput,
    outputSchema: z.array(DealSchema),
    outputSample: SAMPLE_DEALS,
    implementation: (input) => client.listDeals(input),
  }

  const listAccounts: QuerySpec<
    typeof ListAccountsInput,
    z.ZodArray<typeof AccountSummarySchema>
  > = {
    kind: 'query',
    id: 'listAccounts',
    name: 'List accounts',
    description:
      'Accounts with their owner, the count and value of open deals, and when the last note was added. Filter by owner (use "me" for the signed-in user) or industry.',
    inputSchema: ListAccountsInput,
    outputSchema: z.array(AccountSummarySchema),
    outputSample: [
      {
        id: 'acc_s1',
        name: 'Alder Street Dance',
        industry: 'Fitness',
        city: 'Tacoma',
        ownerId: 'usr_s1',
        ownerName: 'Robin Vale',
        openDealCount: 2,
        openDealValue: 27600,
        lastActivityAt: '2027-02-24T15:30:00.000Z',
      },
      {
        id: 'acc_s2',
        name: 'Moss Lane Barbers',
        industry: 'Retail',
        city: 'Eugene',
        ownerId: 'usr_s2',
        ownerName: 'Casey Ford',
        openDealCount: 2,
        openDealValue: 32400,
        lastActivityAt: null,
      },
      {
        id: 'acc_s3',
        name: 'Brightwater Pools',
        industry: 'Fitness',
        city: 'Spokane',
        ownerId: 'usr_s2',
        ownerName: 'Casey Ford',
        openDealCount: 0,
        openDealValue: 0,
        lastActivityAt: '2026-11-02T09:00:00.000Z',
      },
      {
        id: 'acc_s4',
        name: 'Kestrel Court Tennis',
        industry: 'Sports',
        city: 'Boise',
        ownerId: 'usr_s1',
        ownerName: 'Robin Vale',
        openDealCount: 2,
        openDealValue: 20400,
        lastActivityAt: '2027-02-18T14:00:00.000Z',
      },
    ],
    implementation: (input) => client.listAccounts(input),
  }

  const getAccount: QuerySpec<typeof AccountIdInput, typeof AccountSchema> = {
    kind: 'query',
    id: 'getAccount',
    name: 'Get an account',
    description:
      'One account with its contacts (name and title), its open deals and its five newest notes.',
    inputSchema: AccountIdInput,
    outputSchema: AccountSchema,
    outputSample: SAMPLE_ACCOUNT,
    implementation: async ({ accountId }) =>
      forFeature(await client.getAccount(accountId)),
  }

  const watchPipelineTotals: SubscriptionSpec<
    typeof PipelineInput,
    z.ZodArray<typeof StageTotalSchema>
  > = {
    kind: 'subscription',
    id: 'watchPipelineTotals',
    name: 'Watch pipeline totals',
    description:
      'The count and total value of deals in each stage, in pipeline order, kept up to date. Filter by owner (use "me" for the signed-in user).',
    inputSchema: PipelineInput,
    outputSchema: z.array(StageTotalSchema),
    outputSample: SAMPLE_TOTALS,
    implementation: (emit, input) =>
      follow([client.onChange], () => client.pipelineTotals(input), emit),
  }

  const watchCurrentAccount: SubscriptionSpec<
    z.ZodObject<Record<string, never>>,
    z.ZodNullable<typeof AccountSchema>
  > = {
    kind: 'subscription',
    id: 'watchCurrentAccount',
    name: 'Watch the open account',
    description:
      'The account the user has open, with its contacts, open deals and five newest notes, kept up to date. Null when no account is open.',
    inputSchema: z.object({}),
    outputSchema: AccountSchema.nullable(),
    outputSample: SAMPLE_ACCOUNT,
    implementation: (emit) =>
      follow(
        [client.onChange, client.currentAccountId.subscribe],
        async () => {
          const id = client.currentAccountId.get()
          return id === null ? null : forFeature(await client.getAccount(id))
        },
        emit,
      ),
  }

  const moveDealStage: QuerySpec<typeof MoveDealStageInput, typeof DealSchema> =
    {
      kind: 'mutation',
      id: 'moveDealStage',
      name: 'Move a deal to another stage',
      description:
        'Moves a deal to a stage and returns the updated deal. Only the deal owner or a sales manager may do this: check canEdit first, and show the error message if it is refused.',
      inputSchema: MoveDealStageInput,
      outputSchema: DealSchema,
      outputSample: {
        id: 'deal_s1',
        name: 'Front desk rollout',
        accountId: 'acc_s1',
        accountName: 'Alder Street Dance',
        amount: 18000,
        stage: 'won',
        ownerId: 'usr_s1',
        ownerName: 'Robin Vale',
        expectedCloseDate: '2027-03-06',
        daysInStage: 0,
        canEdit: true,
      },
      implementation: (input) => client.moveDealStage(input),
    }

  const addNote: QuerySpec<typeof AddNoteInput, typeof NoteSchema> = {
    kind: 'mutation',
    id: 'addNote',
    name: 'Add a note to an account',
    description:
      'Adds a note (1 to 1000 characters) to an account, as the signed-in user, and returns it. Notes are internal: customers never see them.',
    inputSchema: AddNoteInput,
    outputSchema: NoteSchema,
    outputSample: {
      id: 'note_s3',
      authorName: 'Robin Vale',
      body: 'Called Noor. She will sign once the board approves on Friday.',
      createdAt: '2027-02-26T11:00:00.000Z',
    },
    implementation: (input) => client.addNote(input),
  }

  const openAccount: QuerySpec<
    typeof AccountIdInput,
    typeof OpenedAccountSchema
  > = {
    kind: 'mutation',
    id: 'openAccount',
    name: 'Open an account page',
    description:
      "Takes the user to an account's page in the CRM, for example when they click an account in a list. Returns the account's id and name.",
    inputSchema: AccountIdInput,
    outputSchema: OpenedAccountSchema,
    outputSample: { id: 'acc_s1', name: 'Alder Street Dance' },
    implementation: async ({ accountId }) => {
      // Reading it first checks the account exists and the user may see it.
      const account = await client.getAccount(accountId)
      await openPage(`/crm/accounts/${encodeURIComponent(account.id)}`)
      return { id: account.id, name: account.name }
    },
  }

  return {
    listDeals,
    listAccounts,
    getAccount,
    watchPipelineTotals,
    watchCurrentAccount,
    moveDealStage,
    addNote,
    openAccount,
  }
}

type Capabilities = ReturnType<typeof createCapabilities>

export type { Capabilities }

export { createCapabilities, forFeature }

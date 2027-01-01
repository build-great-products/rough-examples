import { z } from 'zod'

// The CRM's records as the API returns them. Shared by the server API, the
// pages and the capabilities, so all three agree on one shape.

const STAGES = [
  'lead',
  'qualified',
  'proposal',
  'negotiation',
  'won',
  'lost',
] as const
const OPEN_STAGES = ['lead', 'qualified', 'proposal', 'negotiation'] as const

const StageSchema = z.enum(STAGES)
type Stage = z.infer<typeof StageSchema>

const STAGE_LABELS: Record<Stage, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
}

const isOpen = (stage: Stage): boolean =>
  (OPEN_STAGES as readonly string[]).includes(stage)

const ROLES = ['manager', 'rep', 'viewer'] as const
type Role = (typeof ROLES)[number]

type User = { id: string; name: string; role: Role }

const DateString = z.iso.date()

const DealSchema = z.object({
  id: z.string(),
  name: z.string(),
  accountId: z.string(),
  accountName: z.string(),
  amount: z.number().int().describe('In US dollars.'),
  stage: StageSchema,
  ownerId: z.string(),
  ownerName: z.string(),
  expectedCloseDate: DateString,
  daysInStage: z
    .number()
    .int()
    .nonnegative()
    .describe('Days since the deal entered its current stage.'),
  canEdit: z
    .boolean()
    .describe(
      'Whether the signed-in user may move this deal (its owner or a manager).',
    ),
})
type Deal = z.infer<typeof DealSchema>

const AccountSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  industry: z.string(),
  city: z.string(),
  ownerId: z.string(),
  ownerName: z.string(),
  openDealCount: z.number().int().nonnegative(),
  openDealValue: z.number().int().nonnegative().describe('In US dollars.'),
  lastActivityAt: z.iso
    .datetime()
    .nullable()
    .describe('When the last note was added. Null when there are none.'),
})
type AccountSummary = z.infer<typeof AccountSummarySchema>

const NoteSchema = z.object({
  id: z.string(),
  authorName: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime(),
})
type Note = z.infer<typeof NoteSchema>

// A contact as the app's own pages show it. Features get ContactSchema
// below, without the email and phone.
type ContactDetails = {
  id: string
  name: string
  title: string
  email: string
  phone: string
}

const ContactSchema = z.object({
  id: z.string(),
  name: z.string(),
  title: z.string(),
})

type AccountDetails = Omit<
  AccountSummary,
  'openDealCount' | 'openDealValue'
> & {
  contacts: ContactDetails[]
  openDeals: Deal[]
  recentNotes: Note[]
}

const AccountSchema = AccountSummarySchema.omit({
  openDealCount: true,
  openDealValue: true,
}).extend({
  contacts: z.array(ContactSchema),
  openDeals: z.array(DealSchema),
  recentNotes: z
    .array(NoteSchema)
    .describe('The five newest notes, newest first.'),
})
type Account = z.infer<typeof AccountSchema>

const StageTotalSchema = z.object({
  stage: StageSchema,
  count: z.number().int().nonnegative(),
  value: z.number().int().nonnegative().describe('In US dollars.'),
})
type StageTotal = z.infer<typeof StageTotalSchema>

const NOTE_MAX = 1000

// Inputs, checked by the server API and used as the capabilities' input
// schemas. Every field is a choice a user makes.
const OwnerFilter = z
  .string()
  .max(40)
  .optional()
  .describe("A user id, or 'me' for the signed-in user. Omit for everyone.")

const ListDealsInput = z.object({
  stage: StageSchema.optional().describe('Omit for every stage.'),
  ownerId: OwnerFilter,
  closingBefore: DateString.optional().describe(
    'Only deals expected to close on or before this date (YYYY-MM-DD).',
  ),
})
type ListDealsInput = z.infer<typeof ListDealsInput>

const ListAccountsInput = z.object({
  ownerId: OwnerFilter,
  industry: z.string().max(60).optional().describe('For example Healthcare.'),
})
type ListAccountsInput = z.infer<typeof ListAccountsInput>

const PipelineInput = z.object({ ownerId: OwnerFilter })
type PipelineInput = z.infer<typeof PipelineInput>

const AccountIdInput = z.object({ accountId: z.string().max(40) })

// What openAccount answers: the account the app went to.
const OpenedAccountSchema = z.object({ id: z.string(), name: z.string() })

const MoveDealStageInput = z.object({
  dealId: z.string().max(40),
  stage: StageSchema,
})
type MoveDealStageInput = z.infer<typeof MoveDealStageInput>

const AddNoteInput = z.object({
  accountId: z.string().max(40),
  body: z.string().trim().min(1).max(NOTE_MAX),
})
type AddNoteInput = z.infer<typeof AddNoteInput>

export type {
  Account,
  AccountDetails,
  AccountSummary,
  ContactDetails,
  Deal,
  Note,
  Role,
  Stage,
  StageTotal,
  User,
}

export {
  AccountIdInput,
  AccountSchema,
  AccountSummarySchema,
  AddNoteInput,
  DealSchema,
  isOpen,
  ListAccountsInput,
  ListDealsInput,
  MoveDealStageInput,
  NOTE_MAX,
  NoteSchema,
  OPEN_STAGES,
  OpenedAccountSchema,
  PipelineInput,
  STAGE_LABELS,
  STAGES,
  StageSchema,
  StageTotalSchema,
}

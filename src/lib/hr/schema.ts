import { z } from 'zod'

// The HR app's records as its API returns them. Shared by the server API,
// the pages and the capabilities, so all three agree on one shape.

const LEAVE_TYPES = ['annual', 'personal', 'unpaid'] as const
const LeaveTypeSchema = z.enum(LEAVE_TYPES)
type LeaveType = z.infer<typeof LeaveTypeSchema>

const LEAVE_STATUSES = ['pending', 'approved', 'declined'] as const
const LeaveStatusSchema = z.enum(LEAVE_STATUSES)
type LeaveStatus = z.infer<typeof LeaveStatusSchema>

const SITE_IDS = ['harbour', 'millbrook', 'quarry'] as const
const SiteIdSchema = z.enum(SITE_IDS)
type SiteId = z.infer<typeof SiteIdSchema>

const EMPLOYMENT_TYPES = ['full_time', 'part_time', 'casual'] as const
const EmploymentTypeSchema = z.enum(EMPLOYMENT_TYPES)
type EmploymentType = z.infer<typeof EmploymentTypeSchema>

// What a person may do in the app. Managers look after one site's team;
// HR looks after everyone.
const ROLES = ['staff', 'manager', 'hr'] as const
type Role = (typeof ROLES)[number]

type User = { id: string; name: string; role: Role; siteId: SiteId }

const DateString = z.iso.date()
const TimeString = z.iso.time({ precision: -1 }).describe('24-hour HH:MM.')

const LeaveRequestSchema = z.object({
  id: z.string(),
  employeeId: z.string(),
  employeeName: z.string(),
  siteName: z.string(),
  leaveType: LeaveTypeSchema,
  startDate: DateString,
  endDate: DateString,
  workingDays: z
    .number()
    .nonnegative()
    .describe('Monday to Friday days the leave covers.'),
  status: LeaveStatusSchema,
  note: z.string(),
  createdAt: z.iso.datetime(),
  decidedByName: z.string().nullable(),
  declineReason: z.string().nullable(),
  balanceAfter: z
    .number()
    .nullable()
    .describe(
      'Days of this leave type the person would have left if this pending request is approved, after their other pending requests. Null for unpaid leave and for decided requests.',
    ),
  teammatesAway: z
    .number()
    .int()
    .nonnegative()
    .describe(
      'How many other people at the same site have approved leave that overlaps these dates.',
    ),
  canDecide: z
    .boolean()
    .describe(
      'Whether the signed-in user may approve or decline it: pending, not their own, and they are the person’s manager or in HR.',
    ),
})
type LeaveRequest = z.infer<typeof LeaveRequestSchema>

// Someone away, without the kind of leave: teammates see that a person is
// away, not why.
const AwaySchema = z.object({
  employeeId: z.string(),
  employeeName: z.string(),
  jobTitle: z.string(),
  siteName: z.string(),
  startDate: DateString,
  endDate: DateString,
})
type Away = z.infer<typeof AwaySchema>

const BalanceSchema = z.object({
  available: z
    .number()
    .describe('Days left now, after approved leave is taken off.'),
  pending: z.number().nonnegative().describe('Days in pending requests.'),
  after: z
    .number()
    .describe(
      'Days left if the pending requests and this one are all approved. Below zero means not enough.',
    ),
})

// The leave request the user is filling in, with what the server works out
// from it. The note stays in the browser.
const DraftLeaveSchema = z.object({
  leaveType: LeaveTypeSchema,
  startDate: DateString.nullable().describe('Null until the user picks one.'),
  endDate: DateString.nullable().describe('Null until the user picks one.'),
  note: z.string(),
  workingDays: z
    .number()
    .nonnegative()
    .describe(
      'Monday to Friday days between the two dates. 0 when a date is missing or the end is before the start.',
    ),
  noticeDays: z
    .number()
    .int()
    .nullable()
    .describe(
      'Days from today to the start date. Negative for a date in the past; null with no start date.',
    ),
  balance: BalanceSchema.nullable().describe(
    'The user’s balance for this leave type. Null for unpaid leave.',
  ),
  teammatesAway: z
    .array(AwaySchema.omit({ siteName: true }))
    .describe(
      'Other people at the user’s site with approved leave overlapping the dates.',
    ),
})
type DraftLeave = z.infer<typeof DraftLeaveSchema>

// The pay rules in the Brambleway kitchen agreement, as data, so a Feature
// checks against the same numbers the app uses.
const PayRulesSchema = z.object({
  breakAfterHours: z
    .number()
    .describe('A shift longer than this needs an unpaid break.'),
  minBreakMinutes: z.number().int(),
  minRestHours: z
    .number()
    .describe('Hours needed between the end of one shift and the next.'),
  maxShiftHours: z.number().describe('Longest shift, start to end.'),
  ordinaryWeekHours: z
    .number()
    .describe('Paid hours in a Monday to Sunday week before overtime.'),
  lateFrom: TimeString.describe(
    'Hours worked from this time until 06:00 the next morning are paid the late rate.',
  ),
})
type PayRules = z.infer<typeof PayRulesSchema>

const DraftShiftSchema = z.object({
  date: DateString.nullable(),
  startTime: TimeString.nullable(),
  endTime: TimeString.nullable(),
  breakMinutes: z.number().int().nonnegative(),
  spanHours: z
    .number()
    .nonnegative()
    .describe(
      'Start to end in hours. A shift that ends before it starts ends the next day.',
    ),
  paidHours: z.number().nonnegative().describe('Span minus the break.'),
  endsNextDay: z.boolean(),
  lateHours: z
    .number()
    .nonnegative()
    .describe('Hours worked between lateFrom and 06:00.'),
  restHoursBefore: z
    .number()
    .nullable()
    .describe(
      'Hours since the end of the user’s previous shift. Null when there is none in the week before.',
    ),
  weekHoursBefore: z
    .number()
    .nonnegative()
    .describe('Paid hours already logged in the same Monday to Sunday week.'),
  weekHoursWithThis: z.number().nonnegative(),
  rules: PayRulesSchema,
})
type DraftShift = z.infer<typeof DraftShiftSchema>

const EmployeeSchema = z.object({
  id: z.string(),
  name: z.string(),
  jobTitle: z.string(),
  siteName: z.string(),
  managerName: z.string().nullable(),
  employmentType: EmploymentTypeSchema,
  startDate: DateString.describe('When they started at Brambleway.'),
  balances: z
    .object({ annual: z.number(), personal: z.number() })
    .nullable()
    .describe(
      'Leave balances in days. Null for casual staff, and for people the user does not look after.',
    ),
  upcomingLeave: z
    .array(
      z.object({
        startDate: DateString,
        endDate: DateString,
        status: LeaveStatusSchema.exclude(['declined']),
        leaveType: LeaveTypeSchema.nullable().describe(
          'Null when the user may see that they are away but not why.',
        ),
      }),
    )
    .describe(
      'Approved leave (and pending, for people the user looks after) that has not ended yet, soonest first.',
    ),
  hoursThisWeek: z
    .number()
    .nullable()
    .describe(
      'Paid hours logged this Monday to Sunday week. Null for people the user does not look after.',
    ),
})
type Employee = z.infer<typeof EmployeeSchema>

// Employee details the app's own pages show. Features get EmployeeSchema,
// without contact details.
type EmployeeDetails = Employee & {
  email: string
  phone: string
  siteId: SiteId
  managerId: string | null
}

type Shift = {
  id: string
  date: string
  startTime: string
  endTime: string
  breakMinutes: number
  paidHours: number
}

const NOTE_MAX = 300
const OwnerFilter = z
  .string()
  .max(40)
  .optional()
  .describe("An employee id, or 'me' for the signed-in user.")

// Inputs, checked by the server API and used as the capabilities' input
// schemas. Every field is a choice a user makes.
const ListLeaveRequestsInput = z.object({
  status: LeaveStatusSchema.optional().describe('Omit for every status.'),
  employeeId: OwnerFilter.describe(
    "An employee id, or 'me' for the signed-in user. Omit for everyone the user looks after.",
  ),
  from: DateString.optional().describe(
    'Only requests that end on or after this date (YYYY-MM-DD).',
  ),
  to: DateString.optional().describe(
    'Only requests that start on or before this date (YYYY-MM-DD).',
  ),
})
type ListLeaveRequestsInput = z.infer<typeof ListLeaveRequestsInput>

const ListAwayInput = z.object({
  from: DateString.optional().describe('YYYY-MM-DD. Omit for today.'),
  to: DateString.optional().describe(
    'YYYY-MM-DD, at most 92 days after from. Omit for the same day as from.',
  ),
  siteId: SiteIdSchema.optional().describe('Omit for every site.'),
})
type ListAwayInput = z.infer<typeof ListAwayInput>

const RequestIdInput = z.object({ requestId: z.string().max(40) })
type RequestIdInput = z.infer<typeof RequestIdInput>

const DeclineInput = z.object({
  requestId: z.string().max(40),
  reason: z.string().trim().min(1).max(NOTE_MAX),
})
type DeclineInput = z.infer<typeof DeclineInput>

const EmployeeIdInput = z.object({ employeeId: z.string().max(40) })

const OpenedEmployeeSchema = z.object({ id: z.string(), name: z.string() })

// The app's own forms: what the browser sends to work out a draft, and to
// submit one. Features never call these.
const LeavePreviewInput = z.object({
  leaveType: LeaveTypeSchema,
  startDate: DateString.optional(),
  endDate: DateString.optional(),
})
type LeavePreviewInput = z.infer<typeof LeavePreviewInput>

const SubmitLeaveInput = z
  .object({
    leaveType: LeaveTypeSchema,
    startDate: DateString,
    endDate: DateString,
    note: z.string().trim().max(NOTE_MAX),
  })
  .refine((input) => input.endDate >= input.startDate, {
    message: 'The leave ends before it starts.',
  })
type SubmitLeaveInput = z.infer<typeof SubmitLeaveInput>

const ShiftPreviewInput = z.object({
  date: DateString.optional(),
  startTime: TimeString.optional(),
  endTime: TimeString.optional(),
  breakMinutes: z.coerce.number().int().min(0).max(240).default(0),
})
type ShiftPreviewInput = z.infer<typeof ShiftPreviewInput>

const AddShiftInput = z.object({
  date: DateString,
  startTime: TimeString,
  endTime: TimeString,
  breakMinutes: z.number().int().min(0).max(240),
})
type AddShiftInput = z.infer<typeof AddShiftInput>

export type {
  Away,
  DraftLeave,
  DraftShift,
  Employee,
  EmployeeDetails,
  EmploymentType,
  LeaveRequest,
  LeaveStatus,
  LeaveType,
  PayRules,
  Role,
  Shift,
  SiteId,
  User,
}

export {
  AddShiftInput,
  AwaySchema,
  DeclineInput,
  DraftLeaveSchema,
  DraftShiftSchema,
  EmployeeIdInput,
  EmployeeSchema,
  LEAVE_TYPES,
  LeavePreviewInput,
  LeaveRequestSchema,
  ListAwayInput,
  ListLeaveRequestsInput,
  NOTE_MAX,
  OpenedEmployeeSchema,
  RequestIdInput,
  ShiftPreviewInput,
  SITE_IDS,
  SubmitLeaveInput,
}

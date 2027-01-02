import { z } from 'zod'

import type { HrClient } from './client.ts'
import type {
  Away,
  DraftLeave,
  DraftShift,
  Employee,
  EmployeeDetails,
  LeaveRequest,
} from './schema.ts'

import {
  AwaySchema,
  DeclineInput,
  DraftLeaveSchema,
  DraftShiftSchema,
  EmployeeIdInput,
  EmployeeSchema,
  LeaveRequestSchema,
  ListAwayInput,
  ListLeaveRequestsInput,
  OpenedEmployeeSchema,
  RequestIdInput,
} from './schema.ts'

// The HR app's Rough capabilities, as plain definitions over the browser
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

// The app's own profile page shows email and phone; a Feature gets neither.
const forFeature = ({
  email: _email,
  phone: _phone,
  siteId: _siteId,
  managerId: _managerId,
  ...employee
}: EmployeeDetails): Employee => employee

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
// page loads, so "away this week" and "next month" stay true whenever a
// Feature is previewed or its screenshot taken.
const inDays = (days: number): string =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)

const agoIso = (days: number): string =>
  new Date(Date.now() - days * 86_400_000).toISOString()

// Made-up records for Builder previews and Feature screenshots, with the
// awkward cases: a balance that would go below zero, a request the user
// can't decide, a declined one with its reason, unpaid leave with no
// balance, and teammates already away on the same dates. The names are not
// the seed's, so a screenshot never looks like live data.
const SAMPLE_REQUESTS: LeaveRequest[] = [
  {
    id: 'lv_s1',
    employeeId: 'emp_s1',
    employeeName: 'Ada Brook',
    siteName: 'Dock Road',
    leaveType: 'annual',
    startDate: inDays(8),
    endDate: inDays(12),
    workingDays: 5,
    status: 'pending',
    note: 'My brother’s wedding.',
    createdAt: agoIso(1),
    decidedByName: null,
    declineReason: null,
    balanceAfter: 3.5,
    teammatesAway: 2,
    canDecide: true,
  },
  {
    id: 'lv_s2',
    employeeId: 'emp_s2',
    employeeName: 'Jules Park',
    siteName: 'Dock Road',
    leaveType: 'annual',
    startDate: inDays(15),
    endDate: inDays(21),
    workingDays: 5,
    status: 'pending',
    note: 'A trip home.',
    createdAt: agoIso(2),
    decidedByName: null,
    declineReason: null,
    balanceAfter: -2,
    teammatesAway: 0,
    canDecide: true,
  },
  {
    id: 'lv_s3',
    employeeId: 'emp_s3',
    employeeName: 'Milo Grant',
    siteName: 'Dock Road',
    leaveType: 'unpaid',
    startDate: inDays(4),
    endDate: inDays(4),
    workingDays: 1,
    status: 'pending',
    note: 'Moving flat.',
    createdAt: agoIso(3),
    decidedByName: null,
    declineReason: null,
    balanceAfter: null,
    teammatesAway: 1,
    canDecide: true,
  },
  {
    id: 'lv_s4',
    employeeId: 'emp_me',
    employeeName: 'Wren Castillo',
    siteName: 'Dock Road',
    leaveType: 'annual',
    startDate: inDays(30),
    endDate: inDays(34),
    workingDays: 5,
    status: 'pending',
    note: '',
    createdAt: agoIso(4),
    decidedByName: null,
    declineReason: null,
    balanceAfter: 7,
    teammatesAway: 0,
    canDecide: false,
  },
  {
    id: 'lv_s5',
    employeeId: 'emp_s4',
    employeeName: 'Sam Ellery',
    siteName: 'Dock Road',
    leaveType: 'personal',
    startDate: inDays(-1),
    endDate: inDays(1),
    workingDays: 2,
    status: 'approved',
    note: 'Flu.',
    createdAt: agoIso(2),
    decidedByName: 'Wren Castillo',
    declineReason: null,
    balanceAfter: null,
    teammatesAway: 0,
    canDecide: false,
  },
  {
    id: 'lv_s6',
    employeeId: 'emp_s3',
    employeeName: 'Milo Grant',
    siteName: 'Dock Road',
    leaveType: 'unpaid',
    startDate: inDays(-24),
    endDate: inDays(-22),
    workingDays: 3,
    status: 'declined',
    note: 'Festival weekend.',
    createdAt: agoIso(35),
    decidedByName: 'Wren Castillo',
    declineReason: 'We are short that weekend. Can you swap with Jules?',
    balanceAfter: null,
    teammatesAway: 1,
    canDecide: false,
  },
]

const SAMPLE_AWAY: Away[] = [
  {
    employeeId: 'emp_s4',
    employeeName: 'Sam Ellery',
    jobTitle: 'Cook',
    siteName: 'Dock Road',
    startDate: inDays(-1),
    endDate: inDays(1),
  },
  {
    employeeId: 'emp_s5',
    employeeName: 'Rosa Lind',
    jobTitle: 'Baker',
    siteName: 'Elm Park',
    startDate: inDays(-3),
    endDate: inDays(4),
  },
  {
    employeeId: 'emp_s6',
    employeeName: 'Theo Marsh',
    jobTitle: 'Barista',
    siteName: 'Dock Road',
    startDate: inDays(2),
    endDate: inDays(9),
  },
  {
    employeeId: 'emp_s7',
    employeeName: 'Ines Cole',
    jobTitle: 'Site manager',
    siteName: 'Elm Park',
    startDate: inDays(10),
    endDate: inDays(14),
  },
]

// One draft that trips the checks a Feature is likely to make: not enough
// balance, short notice and two teammates away.
const SAMPLE_DRAFT_LEAVE: DraftLeave = {
  leaveType: 'annual',
  startDate: inDays(9),
  endDate: inDays(15),
  note: 'Family wedding up north.',
  workingDays: 5,
  noticeDays: 9,
  balance: { available: 4, pending: 2, after: -3 },
  teammatesAway: [
    {
      employeeId: 'emp_s2',
      employeeName: 'Jules Park',
      jobTitle: 'Cook',
      startDate: inDays(8),
      endDate: inDays(12),
    },
    {
      employeeId: 'emp_s6',
      employeeName: 'Theo Marsh',
      jobTitle: 'Barista',
      startDate: inDays(2),
      endDate: inDays(9),
    },
  ],
}

// One shift that breaks several rules at once: too long, too short a
// break, too little rest after the last shift, and into overtime.
const SAMPLE_DRAFT_SHIFT: DraftShift = {
  date: inDays(0),
  startTime: '07:00',
  endTime: '19:30',
  breakMinutes: 20,
  spanHours: 12.5,
  paidHours: 12.17,
  endsNextDay: false,
  lateHours: 0,
  restHoursBefore: 8,
  weekHoursBefore: 30.5,
  weekHoursWithThis: 42.67,
  rules: {
    breakAfterHours: 5,
    minBreakMinutes: 30,
    minRestHours: 10,
    maxShiftHours: 12,
    ordinaryWeekHours: 38,
    lateFrom: '22:00',
  },
}

const SAMPLE_EMPLOYEE: Employee = {
  id: 'emp_s1',
  name: 'Ada Brook',
  jobTitle: 'Sous chef',
  siteName: 'Dock Road',
  managerName: 'Wren Castillo',
  employmentType: 'full_time',
  startDate: '2022-05-09',
  balances: { annual: 8.5, personal: 3 },
  upcomingLeave: [
    {
      startDate: inDays(8),
      endDate: inDays(12),
      status: 'pending',
      leaveType: 'annual',
    },
    {
      startDate: inDays(40),
      endDate: inDays(41),
      status: 'approved',
      leaveType: 'personal',
    },
  ],
  hoursThisWeek: 31.5,
}

// `openPage` takes the app to one of its own pages. A Feature runs in a
// sandboxed iframe that can't navigate the app's tab, so openEmployee asks
// the app to do it; the layout passes SvelteKit's goto().
const createCapabilities = (
  client: HrClient,
  openPage: (path: string) => Promise<void> = async () => {},
) => {
  const watchDraftLeaveRequest: SubscriptionSpec<
    z.ZodObject<Record<string, never>>,
    z.ZodNullable<typeof DraftLeaveSchema>
  > = {
    kind: 'subscription',
    id: 'watchDraftLeaveRequest',
    name: 'Watch the leave request being filled in',
    description:
      'The leave request the signed-in user is filling in, updated as they type: type, dates and note, with the working days it covers, days of notice, their balance before and after, and teammates at their site already away on those dates. Read only: a Feature can check the request but not change or submit it. Null when the form is not open.',
    inputSchema: z.object({}),
    outputSchema: DraftLeaveSchema.nullable(),
    outputSample: SAMPLE_DRAFT_LEAVE,
    implementation: (emit) =>
      follow(
        [client.onChange, client.leaveForm.subscribe],
        async () => {
          const form = client.leaveForm.get()
          if (form === null) {
            return null
          }
          return { ...(await client.previewLeave(form)), note: form.note }
        },
        emit,
      ),
  }

  const watchDraftShift: SubscriptionSpec<
    z.ZodObject<Record<string, never>>,
    z.ZodNullable<typeof DraftShiftSchema>
  > = {
    kind: 'subscription',
    id: 'watchDraftShift',
    name: 'Watch the shift being logged',
    description:
      'The timesheet entry the signed-in user is filling in, updated as they type: date, start, end and break, with the paid hours, late hours, hours of rest since their previous shift, their hours so far this week, and the pay rules to check it against. Read only. Null when the form is not open.',
    inputSchema: z.object({}),
    outputSchema: DraftShiftSchema.nullable(),
    outputSample: SAMPLE_DRAFT_SHIFT,
    implementation: (emit) =>
      follow(
        [client.onChange, client.shiftForm.subscribe],
        async () => {
          const form = client.shiftForm.get()
          return form === null ? null : client.previewShift(form)
        },
        emit,
      ),
  }

  const listLeaveRequests: QuerySpec<
    typeof ListLeaveRequestsInput,
    z.ZodArray<typeof LeaveRequestSchema>
  > = {
    kind: 'query',
    id: 'listLeaveRequests',
    name: 'List leave requests',
    description:
      'Leave requests the signed-in user may see: their own and, for a manager, their team’s. Newest first. Each has the working days, status, the balance left if approved, how many teammates are already away, and canDecide. Filter by status, by person (use "me" for the signed-in user) and by dates.',
    inputSchema: ListLeaveRequestsInput,
    outputSchema: z.array(LeaveRequestSchema),
    outputSample: SAMPLE_REQUESTS,
    implementation: (input) => client.listLeaveRequests(input),
  }

  const listWhoIsAway: QuerySpec<
    typeof ListAwayInput,
    z.ZodArray<typeof AwaySchema>
  > = {
    kind: 'query',
    id: 'listWhoIsAway',
    name: 'List who is away',
    description:
      'People with approved leave between two dates (up to 92 days apart), at every site or one, soonest first. Says who is away and when, never why. Omit the dates for today.',
    inputSchema: ListAwayInput,
    outputSchema: z.array(AwaySchema),
    outputSample: SAMPLE_AWAY,
    implementation: (input) => client.listWhoIsAway(input),
  }

  const watchCurrentEmployee: SubscriptionSpec<
    z.ZodObject<Record<string, never>>,
    z.ZodNullable<typeof EmployeeSchema>
  > = {
    kind: 'subscription',
    id: 'watchCurrentEmployee',
    name: 'Watch the open profile',
    description:
      'The person whose profile the user has open: job, site, manager, start date, upcoming leave, and, for people the user looks after, leave balances and hours this week. Kept up to date. Null when no profile is open.',
    inputSchema: z.object({}),
    outputSchema: EmployeeSchema.nullable(),
    outputSample: SAMPLE_EMPLOYEE,
    implementation: (emit) =>
      follow(
        [client.onChange, client.currentEmployeeId.subscribe],
        async () => {
          const id = client.currentEmployeeId.get()
          return id === null ? null : forFeature(await client.getEmployee(id))
        },
        emit,
      ),
  }

  const approveLeave: QuerySpec<
    typeof RequestIdInput,
    typeof LeaveRequestSchema
  > = {
    kind: 'mutation',
    id: 'approveLeave',
    name: 'Approve a leave request',
    description:
      'Approves a pending leave request and returns it. Only the person’s manager or HR may, never the person themselves, and paid leave needs enough balance. Check canDecide first, and show the error message if it is refused.',
    inputSchema: RequestIdInput,
    outputSchema: LeaveRequestSchema,
    outputSample: {
      ...(SAMPLE_REQUESTS[0] as LeaveRequest),
      status: 'approved',
      decidedByName: 'Wren Castillo',
      balanceAfter: null,
      canDecide: false,
    },
    implementation: ({ requestId }) => client.approveLeave(requestId),
  }

  const declineLeave: QuerySpec<
    typeof DeclineInput,
    typeof LeaveRequestSchema
  > = {
    kind: 'mutation',
    id: 'declineLeave',
    name: 'Decline a leave request',
    description:
      'Declines a pending leave request with a reason (1 to 300 characters) the person will see, and returns it. The same people may decline as may approve: check canDecide first.',
    inputSchema: DeclineInput,
    outputSchema: LeaveRequestSchema,
    outputSample: {
      ...(SAMPLE_REQUESTS[1] as LeaveRequest),
      status: 'declined',
      decidedByName: 'Wren Castillo',
      declineReason: 'Not enough annual leave left for a full week.',
      balanceAfter: null,
      canDecide: false,
    },
    implementation: (input) => client.declineLeave(input),
  }

  const openEmployee: QuerySpec<
    typeof EmployeeIdInput,
    typeof OpenedEmployeeSchema
  > = {
    kind: 'mutation',
    id: 'openEmployee',
    name: 'Open a profile',
    description:
      "Takes the user to a person's profile page, for example when they click a name in a list. Returns the person's id and name.",
    inputSchema: EmployeeIdInput,
    outputSchema: OpenedEmployeeSchema,
    outputSample: { id: 'emp_s1', name: 'Ada Brook' },
    implementation: async ({ employeeId }) => {
      // Reading it first checks the person exists and the user may see them.
      const employee = await client.getEmployee(employeeId)
      await openPage(`/hr/people/${encodeURIComponent(employee.id)}`)
      return { id: employee.id, name: employee.name }
    },
  }

  return {
    watchDraftLeaveRequest,
    watchDraftShift,
    listLeaveRequests,
    listWhoIsAway,
    watchCurrentEmployee,
    approveLeave,
    declineLeave,
    openEmployee,
  }
}

type Capabilities = ReturnType<typeof createCapabilities>

export type { Capabilities }

export { createCapabilities, forFeature }

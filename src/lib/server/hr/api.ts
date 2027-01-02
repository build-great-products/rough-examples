import type {
  Away,
  DraftLeave,
  DraftShift,
  EmployeeDetails,
  LeaveRequest,
  LeaveType,
  PayRules,
  Shift,
  SiteId,
  User,
} from '#lib/hr/schema.ts'
import type { Data, StoredEmployee, StoredLeave, StoredShift } from './seed.ts'

import {
  AddShiftInput,
  DeclineInput,
  LeavePreviewInput,
  ListAwayInput,
  ListLeaveRequestsInput,
  RequestIdInput,
  ShiftPreviewInput,
  SubmitLeaveInput,
} from '#lib/hr/schema.ts'

import { addDays, isoDate, SITES } from './seed.ts'

// The HR app's API as plain functions over the data and the signed-in user,
// so the permission checks test without a server. The HTTP routes, the
// pages' load functions and, through those routes, every Rough capability
// call these. Each one checks the user first: a Surface's capability list is
// not an authorization check, and neither is a schema.
//
// Who may see what:
// - Everyone sees who is away and when, but not why.
// - A person sees their own requests, balances and hours in full. So does
//   their manager, and so does HR.
// - Only the person's manager or HR may approve or decline a request, never
//   the person themselves.

type Status = 400 | 401 | 403 | 404 | 409

type Result<T> =
  | { ok: true; value: T }
  | { ok: false; status: Status; error: string }

const fail = (status: Status, error: string): Result<never> => ({
  ok: false,
  status,
  error,
})

// Anyone on the internet can add to this store, so it is capped.
const PENDING_PER_PERSON = 10
const LEAVE_TOTAL = 150
const SHIFTS_PER_PERSON = 40

const PAY_RULES: PayRules = {
  breakAfterHours: 5,
  minBreakMinutes: 30,
  minRestHours: 10,
  maxShiftHours: 12,
  ordinaryWeekHours: 38,
  lateFrom: '22:00',
}

const LONGEST_AWAY_RANGE_DAYS = 92

const parse = <T>(
  schema: { safeParse: (input: unknown) => { success: boolean; data?: T } },
  input: unknown,
): T | undefined => {
  const parsed = schema.safeParse(input)
  return parsed.success ? parsed.data : undefined
}

const round = (value: number): number => Math.round(value * 100) / 100

const userFor = (data: Data, userId: string | undefined): Result<User> => {
  const employee = data.employees.find((entry) => entry.id === userId)
  return employee === undefined
    ? fail(401, 'Sign in to use Brambleway.')
    : {
        ok: true,
        value: {
          id: employee.id,
          name: employee.name,
          role: employee.role,
          siteId: employee.siteId,
        },
      }
}

const employeeById = (data: Data, id: string): StoredEmployee | undefined =>
  data.employees.find((entry) => entry.id === id)

const nameOf = (data: Data, id: string | null): string | null =>
  id === null ? null : (employeeById(data, id)?.name ?? 'Former employee')

// The person themselves, their manager, or HR.
const looksAfter = (user: User, employee: StoredEmployee): boolean =>
  user.role === 'hr' ||
  employee.id === user.id ||
  employee.managerId === user.id

// Pending, not their own, and the person's manager or HR.
const canDecide = (
  user: User,
  employee: StoredEmployee,
  leave: StoredLeave,
): boolean =>
  leave.status === 'pending' &&
  employee.id !== user.id &&
  (user.role === 'hr' || employee.managerId === user.id)

// Monday to Friday days from start to end, both included.
const workingDays = (start: string, end: string): number => {
  let count = 0
  for (
    let day = Date.parse(`${start}T12:00:00Z`);
    day <= Date.parse(`${end}T12:00:00Z`);
    day += 86_400_000
  ) {
    const weekday = new Date(day).getUTCDay()
    if (weekday !== 0 && weekday !== 6) {
      count += 1
    }
  }
  return count
}

const overlaps = (
  leave: { startDate: string; endDate: string },
  from: string,
  to: string,
): boolean => leave.startDate <= to && leave.endDate >= from

const daysBetween = (from: string, to: string): number =>
  Math.round(
    (Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) /
      86_400_000,
  )

const isPaid = (type: LeaveType): type is 'annual' | 'personal' =>
  type !== 'unpaid'

const pendingDays = (data: Data, employeeId: string, type: LeaveType): number =>
  data.leave
    .filter(
      (leave) =>
        leave.employeeId === employeeId &&
        leave.leaveType === type &&
        leave.status === 'pending',
    )
    .reduce(
      (sum, leave) => sum + workingDays(leave.startDate, leave.endDate),
      0,
    )

const available = (employee: StoredEmployee, type: LeaveType): number =>
  isPaid(type) ? (employee.balances?.[type] ?? 0) : 0

// Other people at a site with approved leave overlapping the dates.
const awayAt = (
  data: Data,
  siteId: SiteId,
  from: string,
  to: string,
  exceptId: string,
): StoredLeave[] =>
  data.leave.filter((leave) => {
    const employee = employeeById(data, leave.employeeId)
    return (
      leave.status === 'approved' &&
      leave.employeeId !== exceptId &&
      employee?.siteId === siteId &&
      overlaps(leave, from, to)
    )
  })

const toRequest = (
  data: Data,
  user: User,
  leave: StoredLeave,
  employee: StoredEmployee,
): LeaveRequest => ({
  id: leave.id,
  employeeId: employee.id,
  employeeName: employee.name,
  siteName: SITES[employee.siteId],
  leaveType: leave.leaveType,
  startDate: leave.startDate,
  endDate: leave.endDate,
  workingDays: workingDays(leave.startDate, leave.endDate),
  status: leave.status,
  note: leave.note,
  createdAt: leave.createdAt,
  decidedByName: nameOf(data, leave.decidedById),
  declineReason: leave.declineReason,
  balanceAfter:
    leave.status === 'pending' && isPaid(leave.leaveType)
      ? round(
          available(employee, leave.leaveType) -
            pendingDays(data, employee.id, leave.leaveType),
        )
      : null,
  teammatesAway: new Set(
    awayAt(
      data,
      employee.siteId,
      leave.startDate,
      leave.endDate,
      employee.id,
    ).map((entry) => entry.employeeId),
  ).size,
  canDecide: canDecide(user, employee, leave),
})

// Requests the user may see in full: their own, their team's, or (for HR)
// everyone's. Newest first.
const listLeaveRequests = (
  data: Data,
  user: User,
  input: unknown,
): Result<LeaveRequest[]> => {
  const filter = parse<ListLeaveRequestsInput>(ListLeaveRequestsInput, input)
  if (filter === undefined) {
    return fail(400, 'Those leave filters are not valid.')
  }
  const employeeId = filter.employeeId === 'me' ? user.id : filter.employeeId
  const requests: LeaveRequest[] = []
  for (const leave of data.leave) {
    const employee = employeeById(data, leave.employeeId)
    if (
      employee === undefined ||
      !looksAfter(user, employee) ||
      (employeeId !== undefined && employee.id !== employeeId) ||
      (filter.status !== undefined && leave.status !== filter.status) ||
      (filter.from !== undefined && leave.endDate < filter.from) ||
      (filter.to !== undefined && leave.startDate > filter.to)
    ) {
      continue
    }
    requests.push(toRequest(data, user, leave, employee))
  }
  requests.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return { ok: true, value: requests }
}

// Who is away between two dates, at any site. Everyone may ask; the kind
// of leave is left out.
const listWhoIsAway = (
  data: Data,
  _user: User,
  input: unknown,
  now: Date = new Date(),
): Result<Away[]> => {
  const filter = parse<ListAwayInput>(ListAwayInput, input)
  if (filter === undefined) {
    return fail(400, 'Those dates are not valid.')
  }
  const from = filter.from ?? isoDate(now)
  const to = filter.to ?? from
  if (to < from || daysBetween(from, to) > LONGEST_AWAY_RANGE_DAYS) {
    return fail(
      400,
      `Pick an end date on or after the start, at most ${LONGEST_AWAY_RANGE_DAYS} days later.`,
    )
  }
  const away: Away[] = []
  for (const leave of data.leave) {
    const employee = employeeById(data, leave.employeeId)
    if (
      employee === undefined ||
      leave.status !== 'approved' ||
      !overlaps(leave, from, to) ||
      (filter.siteId !== undefined && employee.siteId !== filter.siteId)
    ) {
      continue
    }
    away.push({
      employeeId: employee.id,
      employeeName: employee.name,
      jobTitle: employee.jobTitle,
      siteName: SITES[employee.siteId],
      startDate: leave.startDate,
      endDate: leave.endDate,
    })
  }
  away.sort(
    (a, b) =>
      a.startDate.localeCompare(b.startDate) ||
      a.employeeName.localeCompare(b.employeeName),
  )
  return { ok: true, value: away }
}

// A request the user may see, or 404. A request the user may not see
// answers the same as one that doesn't exist, so ids can't be probed.
const visibleLeave = (
  data: Data,
  user: User,
  requestId: string,
): Result<{ leave: StoredLeave; employee: StoredEmployee }> => {
  const leave = data.leave.find((entry) => entry.id === requestId)
  const employee =
    leave === undefined ? undefined : employeeById(data, leave.employeeId)
  if (
    leave === undefined ||
    employee === undefined ||
    !looksAfter(user, employee)
  ) {
    return fail(404, 'There is no leave request with that id.')
  }
  return { ok: true, value: { leave, employee } }
}

// Why the user may not decide this request, or undefined when they may.
const refusal = (
  data: Data,
  user: User,
  leave: StoredLeave,
  employee: StoredEmployee,
): Result<never> | undefined => {
  if (leave.status !== 'pending') {
    return fail(409, `This request was already ${leave.status}.`)
  }
  if (employee.id === user.id) {
    const manager = nameOf(data, employee.managerId)
    return fail(
      403,
      manager === null
        ? 'You can’t decide your own leave.'
        : `You can’t decide your own leave. ${manager} (your manager) or HR can.`,
    )
  }
  if (!canDecide(user, employee, leave)) {
    const manager = nameOf(data, employee.managerId) ?? 'their manager'
    return fail(
      403,
      `Only ${manager} (${employee.name}’s manager) or HR can decide this request.`,
    )
  }
  return undefined
}

const approveLeave = (
  data: Data,
  user: User,
  input: unknown,
): Result<LeaveRequest> => {
  const parsed = parse<RequestIdInput>(RequestIdInput, input)
  if (parsed === undefined) {
    return fail(400, 'Give the id of a leave request.')
  }
  const found = visibleLeave(data, user, parsed.requestId)
  if (!found.ok) {
    return found
  }
  const { leave, employee } = found.value
  const refused = refusal(data, user, leave, employee)
  if (refused !== undefined) {
    return refused
  }
  const days = workingDays(leave.startDate, leave.endDate)
  const type = leave.leaveType
  if (isPaid(type)) {
    const left = available(employee, type)
    if (employee.balances === null || left < days) {
      return fail(
        409,
        `${employee.name} has ${left} ${left === 1 ? 'day' : 'days'} of ${type} leave left, and this request needs ${days}.`,
      )
    }
    employee.balances[type] = round(left - days)
  }
  leave.status = 'approved'
  leave.decidedById = user.id
  return { ok: true, value: toRequest(data, user, leave, employee) }
}

const declineLeave = (
  data: Data,
  user: User,
  input: unknown,
): Result<LeaveRequest> => {
  const parsed = parse<DeclineInput>(DeclineInput, input)
  if (parsed === undefined) {
    return fail(400, 'Give the id of a leave request and a reason.')
  }
  const found = visibleLeave(data, user, parsed.requestId)
  if (!found.ok) {
    return found
  }
  const { leave, employee } = found.value
  const refused = refusal(data, user, leave, employee)
  if (refused !== undefined) {
    return refused
  }
  leave.status = 'declined'
  leave.decidedById = user.id
  leave.declineReason = parsed.reason
  return { ok: true, value: toRequest(data, user, leave, employee) }
}

// What the server works out from the leave form as the user fills it in.
// Always for the signed-in user: there is no employee input, so nobody can
// preview someone else's balance.
const previewLeave = (
  data: Data,
  user: User,
  input: unknown,
  now: Date = new Date(),
): Result<Omit<DraftLeave, 'note'>> => {
  const draft = parse<LeavePreviewInput>(LeavePreviewInput, input)
  const me = employeeById(data, user.id)
  if (draft === undefined || me === undefined) {
    return fail(400, 'That leave request is not valid.')
  }
  const start = draft.startDate ?? null
  const end = draft.endDate ?? null
  const inOrder = start !== null && end !== null && end >= start
  const days = inOrder ? workingDays(start, end) : 0
  const type = draft.leaveType
  return {
    ok: true,
    value: {
      leaveType: type,
      startDate: start,
      endDate: end,
      workingDays: days,
      noticeDays: start === null ? null : daysBetween(isoDate(now), start),
      balance: isPaid(type)
        ? {
            available: available(me, type),
            pending: pendingDays(data, me.id, type),
            after: round(
              available(me, type) - pendingDays(data, me.id, type) - days,
            ),
          }
        : null,
      teammatesAway: inOrder
        ? awayAt(data, me.siteId, start, end, me.id).map((leave) => {
            const employee = employeeById(data, leave.employeeId)
            return {
              employeeId: leave.employeeId,
              employeeName: employee?.name ?? '',
              jobTitle: employee?.jobTitle ?? '',
              startDate: leave.startDate,
              endDate: leave.endDate,
            }
          })
        : [],
    },
  }
}

const submitLeave = (
  data: Data,
  user: User,
  input: unknown,
  now: Date = new Date(),
): Result<LeaveRequest> => {
  const request = parse<SubmitLeaveInput>(SubmitLeaveInput, input)
  const me = employeeById(data, user.id)
  if (request === undefined || me === undefined) {
    return fail(
      400,
      'Pick a leave type and dates, with the end on or after the start.',
    )
  }
  if (workingDays(request.startDate, request.endDate) === 0) {
    return fail(400, 'Pick dates that include at least one weekday.')
  }
  const created: StoredLeave = {
    id: `lv_${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    employeeId: me.id,
    leaveType: request.leaveType,
    startDate: request.startDate,
    endDate: request.endDate,
    status: 'pending',
    note: request.note,
    createdAt: now.toISOString(),
    decidedById: null,
    declineReason: null,
  }
  data.leave.push(created)
  // Keep the caps: this person's oldest pending requests go first, then the
  // oldest requests overall.
  const mine = data.leave
    .filter((leave) => leave.employeeId === me.id && leave.status === 'pending')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const drop = new Set(
    mine.slice(0, Math.max(0, mine.length - PENDING_PER_PERSON)),
  )
  data.leave = data.leave.filter((leave) => !drop.has(leave))
  if (data.leave.length > LEAVE_TOTAL) {
    data.leave.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    data.leave = data.leave.slice(data.leave.length - LEAVE_TOTAL)
  }
  return { ok: true, value: toRequest(data, user, created, me) }
}

// A shift as two instants, in minutes since the epoch. Times are wall-clock
// times at the site; UTC keeps the maths free of daylight saving.
const shiftSpan = (shift: {
  date: string
  startTime: string
  endTime: string
}): { start: number; end: number } => {
  const start = Date.parse(`${shift.date}T${shift.startTime}:00Z`) / 60_000
  let end = Date.parse(`${shift.date}T${shift.endTime}:00Z`) / 60_000
  if (end <= start) {
    end += 24 * 60
  }
  return { start, end }
}

const paidHours = (
  shift: StoredShift | Omit<StoredShift, 'id' | 'employeeId'>,
) => {
  const { start, end } = shiftSpan(shift)
  return round(Math.max(0, end - start - shift.breakMinutes) / 60)
}

// Monday of the week a date is in.
const weekOf = (date: string): string => {
  const day = new Date(`${date}T12:00:00Z`)
  const back = (day.getUTCDay() + 6) % 7
  return isoDate(addDays(day, -back))
}

const lateMinutes = (date: string, start: number, end: number): number => {
  const lateStart = Date.parse(`${date}T${PAY_RULES.lateFrom}:00Z`) / 60_000
  // The late rate runs until 06:00 the next morning.
  const lateEnd = lateStart + 8 * 60
  return Math.max(0, Math.min(end, lateEnd) - Math.max(start, lateStart))
}

const weekHours = (data: Data, employeeId: string, date: string): number =>
  round(
    data.shifts
      .filter(
        (shift) =>
          shift.employeeId === employeeId &&
          weekOf(shift.date) === weekOf(date),
      )
      .reduce((sum, shift) => sum + paidHours(shift), 0),
  )

// What the server works out from the timesheet form as the user fills it
// in, with the pay rules as data. For the signed-in user only.
const previewShift = (
  data: Data,
  user: User,
  input: unknown,
): Result<DraftShift> => {
  const draft = parse<ShiftPreviewInput>(ShiftPreviewInput, input)
  if (draft === undefined) {
    return fail(400, 'That shift is not valid.')
  }
  const date = draft.date ?? null
  const startTime = draft.startTime ?? null
  const endTime = draft.endTime ?? null
  const empty = {
    date,
    startTime,
    endTime,
    breakMinutes: draft.breakMinutes,
    spanHours: 0,
    paidHours: 0,
    endsNextDay: false,
    lateHours: 0,
    restHoursBefore: null,
    weekHoursBefore: date === null ? 0 : weekHours(data, user.id, date),
    weekHoursWithThis: date === null ? 0 : weekHours(data, user.id, date),
    rules: PAY_RULES,
  }
  if (date === null || startTime === null || endTime === null) {
    return { ok: true, value: empty }
  }
  const { start, end } = shiftSpan({ date, startTime, endTime })
  const paid = round(Math.max(0, end - start - draft.breakMinutes) / 60)
  const previous = data.shifts
    .filter((shift) => shift.employeeId === user.id)
    .map((shift) => shiftSpan(shift))
    .filter((span) => span.start < start && start - span.end < 7 * 24 * 60)
    .sort((a, b) => b.end - a.end)[0]
  return {
    ok: true,
    value: {
      ...empty,
      spanHours: round((end - start) / 60),
      paidHours: paid,
      endsNextDay: endTime <= startTime,
      lateHours: round(lateMinutes(date, start, end) / 60),
      restHoursBefore:
        previous === undefined ? null : round((start - previous.end) / 60),
      weekHoursWithThis: round(empty.weekHoursBefore + paid),
    },
  }
}

const addShift = (
  data: Data,
  user: User,
  input: unknown,
  now: Date = new Date(),
): Result<Shift> => {
  const shift = parse<AddShiftInput>(AddShiftInput, input)
  if (shift === undefined) {
    return fail(400, 'A shift needs a date, a start and end time, and a break.')
  }
  const { start, end } = shiftSpan(shift)
  if (end - start > 16 * 60) {
    return fail(400, 'A shift can’t be longer than 16 hours.')
  }
  if (shift.date > isoDate(addDays(now, 14))) {
    return fail(
      400,
      'Log shifts you have worked or are rostered for this fortnight.',
    )
  }
  const stored: StoredShift = {
    id: `shf_${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    employeeId: user.id,
    ...shift,
  }
  data.shifts.push(stored)
  const mine = data.shifts
    .filter((entry) => entry.employeeId === user.id)
    .sort((a, b) => shiftSpan(a).start - shiftSpan(b).start)
  const drop = new Set(
    mine.slice(0, Math.max(0, mine.length - SHIFTS_PER_PERSON)),
  )
  data.shifts = data.shifts.filter((entry) => !drop.has(entry))
  return { ok: true, value: toShift(stored) }
}

const toShift = (shift: StoredShift): Shift => ({
  id: shift.id,
  date: shift.date,
  startTime: shift.startTime,
  endTime: shift.endTime,
  breakMinutes: shift.breakMinutes,
  paidHours: paidHours(shift),
})

// The user's shifts in the week of a date, in order. For the timesheet page.
const listMyShifts = (
  data: Data,
  user: User,
  date: string,
): Result<Shift[]> => ({
  ok: true,
  value: data.shifts
    .filter(
      (shift) =>
        shift.employeeId === user.id && weekOf(shift.date) === weekOf(date),
    )
    .sort((a, b) => shiftSpan(a).start - shiftSpan(b).start)
    .map(toShift),
})

// One person, as far as the user may see them: everything for the people
// they look after; for anyone else, when they are away but not why, and no
// balances or hours.
const getEmployee = (
  data: Data,
  user: User,
  employeeId: string,
  now: Date = new Date(),
): Result<EmployeeDetails> => {
  const employee = employeeById(data, employeeId)
  if (employee === undefined) {
    return fail(404, 'There is nobody with that id.')
  }
  const full = looksAfter(user, employee)
  const today = isoDate(now)
  return {
    ok: true,
    value: {
      id: employee.id,
      name: employee.name,
      jobTitle: employee.jobTitle,
      siteId: employee.siteId,
      siteName: SITES[employee.siteId],
      managerId: employee.managerId,
      managerName: nameOf(data, employee.managerId),
      employmentType: employee.employmentType,
      startDate: employee.startDate,
      email: `${employee.name
        .split(' ')[0]
        ?.toLowerCase()
        .normalize('NFD')
        .replace(/[^a-z]/g, '')}@brambleway.example`,
      phone: `+1 555 02${String(data.employees.indexOf(employee) + 10)}`,
      balances:
        full && employee.balances !== null ? { ...employee.balances } : null,
      upcomingLeave: data.leave
        .filter(
          (leave) =>
            leave.employeeId === employee.id &&
            leave.endDate >= today &&
            (leave.status === 'approved' ||
              (full && leave.status === 'pending')),
        )
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .map((leave) => ({
          startDate: leave.startDate,
          endDate: leave.endDate,
          status: leave.status === 'approved' ? 'approved' : 'pending',
          leaveType: full ? leave.leaveType : null,
        })),
      hoursThisWeek: full ? weekHours(data, employee.id, today) : null,
    },
  }
}

// Everyone, for the People page: anyone at Brambleway may see who works
// where and who is away today.
const listPeople = (
  data: Data,
  _user: User,
  now: Date = new Date(),
): Result<
  {
    id: string
    name: string
    jobTitle: string
    siteId: SiteId
    siteName: string
    employmentType: StoredEmployee['employmentType']
    awayToday: boolean
  }[]
> => {
  const today = isoDate(now)
  return {
    ok: true,
    value: data.employees
      .map((employee) => ({
        id: employee.id,
        name: employee.name,
        jobTitle: employee.jobTitle,
        siteId: employee.siteId,
        siteName: SITES[employee.siteId],
        employmentType: employee.employmentType,
        awayToday: data.leave.some(
          (leave) =>
            leave.employeeId === employee.id &&
            leave.status === 'approved' &&
            overlaps(leave, today, today),
        ),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  }
}

export type { Result }

export {
  addShift,
  approveLeave,
  declineLeave,
  getEmployee,
  listLeaveRequests,
  listMyShifts,
  listPeople,
  listWhoIsAway,
  PAY_RULES,
  PENDING_PER_PERSON,
  previewLeave,
  previewShift,
  submitLeave,
  userFor,
  workingDays,
}

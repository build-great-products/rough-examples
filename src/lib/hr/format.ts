import type { EmploymentType, LeaveStatus, LeaveType } from './schema.ts'

// Formatting for the HR app's own pages. Dates are YYYY-MM-DD strings,
// shown as the same calendar day everywhere (no time zone shift).

const initials = (name: string): string =>
  name
    .split(' ')
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase()

const asDate = (iso: string): Date => new Date(`${iso}T12:00:00Z`)

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

const longFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

// "Thu 11 Mar"
const formatDay = (iso: string): string => dayFormat.format(asDate(iso))

// "4 March 2021"
const formatLongDate = (iso: string): string => longFormat.format(asDate(iso))

// "Thu 11 Mar to Mon 15 Mar", or one day on its own.
const formatRange = (start: string, end: string): string =>
  start === end ? formatDay(start) : `${formatDay(start)} to ${formatDay(end)}`

const formatDays = (days: number): string =>
  `${days} ${days === 1 ? 'day' : 'days'}`

const formatHours = (hours: number): string =>
  `${Number.isInteger(hours) ? hours : hours.toFixed(1)} h`

const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  annual: 'Annual',
  personal: 'Personal',
  unpaid: 'Unpaid',
}

const STATUS_LABELS: Record<LeaveStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  declined: 'Declined',
}

const EMPLOYMENT_LABELS: Record<EmploymentType, string> = {
  full_time: 'Full time',
  part_time: 'Part time',
  casual: 'Casual',
}

export {
  EMPLOYMENT_LABELS,
  formatDay,
  formatDays,
  formatHours,
  formatLongDate,
  formatRange,
  initials,
  LEAVE_TYPE_LABELS,
  STATUS_LABELS,
}

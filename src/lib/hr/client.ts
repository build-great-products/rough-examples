import type {
  Away,
  DraftLeave,
  DraftShift,
  EmployeeDetails,
  LeaveRequest,
  LeaveType,
  ListAwayInput,
  ListLeaveRequestsInput,
  Shift,
} from './schema.ts'

// The HR app's API in the browser. The pages and the Rough capabilities
// share one of these, so a change made in either tells both to reload.
// Plain TypeScript, so the capabilities test in Node with a fake fetch.

type Listener = () => void

// A value a page sets and a Subscription follows.
type Value<T> = {
  get: () => T
  set: (value: T) => void
  subscribe: (listener: Listener) => () => void
}

const createValue = <T>(initial: T): Value<T> => {
  let value = initial
  const listeners = new Set<Listener>()
  return {
    get: () => value,
    set: (next) => {
      if (next !== value) {
        value = next
        for (const listener of listeners) {
          listener()
        }
      }
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

// The leave form as the user has filled it in so far. Empty strings for
// dates not picked yet, as the date inputs give them.
type LeaveForm = {
  leaveType: LeaveType
  startDate: string
  endDate: string
  note: string
}

// The timesheet form so far.
type ShiftForm = {
  date: string
  startTime: string
  endTime: string
  breakMinutes: number
}

type HrClient = {
  listLeaveRequests: (input: ListLeaveRequestsInput) => Promise<LeaveRequest[]>
  listWhoIsAway: (input: ListAwayInput) => Promise<Away[]>
  approveLeave: (requestId: string) => Promise<LeaveRequest>
  declineLeave: (input: {
    requestId: string
    reason: string
  }) => Promise<LeaveRequest>
  getEmployee: (employeeId: string) => Promise<EmployeeDetails>
  previewLeave: (form: LeaveForm) => Promise<Omit<DraftLeave, 'note'>>
  submitLeave: (form: LeaveForm) => Promise<LeaveRequest>
  previewShift: (form: ShiftForm) => Promise<DraftShift>
  addShift: (form: ShiftForm) => Promise<Shift>
  // Calls back whenever the data may have changed: after a change from this
  // tab, or when polling sees another visitor's change.
  onChange: (listener: Listener) => () => void
  // What the pages have open: the forms being filled in, and the person
  // whose profile is showing. Null on other pages.
  leaveForm: Value<LeaveForm | null>
  shiftForm: Value<ShiftForm | null>
  currentEmployeeId: Value<string | null>
}

const POLL_MS = 10_000

const query = (
  path: string,
  input: Record<string, string | number | undefined>,
) => {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(input)) {
    if (value !== undefined && value !== '') {
      params.set(name, String(value))
    }
  }
  const search = params.toString()
  return search === '' ? path : `${path}?${search}`
}

const createHrClient = (
  fetcher: typeof fetch = (...args) => fetch(...args),
): HrClient => {
  const listeners = new Set<Listener>()
  const notify = () => {
    for (const listener of listeners) {
      listener()
    }
  }

  // Answers the JSON body, or throws the API's error message.
  const call = async <T>(path: string, body?: unknown): Promise<T> => {
    const response = await fetcher(
      path,
      body === undefined
        ? undefined
        : {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          },
    )
    const json = (await response.json().catch(() => null)) as
      | (T & { error?: undefined })
      | { error: string }
      | null
    if (!response.ok || json === null) {
      throw new Error(
        json?.error ?? `Brambleway did not answer (${response.status})`,
      )
    }
    if (body !== undefined) {
      notify()
    }
    return json as T
  }

  // Poll for other visitors' changes while anyone listens and the tab shows.
  let timer: ReturnType<typeof setInterval> | undefined
  let version: number | undefined
  const poll = async () => {
    if (document.visibilityState !== 'visible') {
      return
    }
    try {
      const next = (await call<{ version: number }>('/hr/api/version')).version
      if (version !== undefined && next !== version) {
        notify()
      }
      version = next
    } catch (error) {
      console.warn('Could not check for changes', error)
    }
  }

  const onChange = (listener: Listener) => {
    listeners.add(listener)
    if (timer === undefined && typeof window !== 'undefined') {
      void poll()
      timer = setInterval(poll, POLL_MS)
    }
    return () => {
      listeners.delete(listener)
      if (listeners.size === 0 && timer !== undefined) {
        clearInterval(timer)
        timer = undefined
      }
    }
  }

  const leavePath = (requestId: string, action: string) =>
    `/hr/api/leave/${encodeURIComponent(requestId)}/${action}`

  return {
    listLeaveRequests: (input) => call(query('/hr/api/leave', input)),
    listWhoIsAway: (input) => call(query('/hr/api/away', input)),
    approveLeave: (requestId) => call(leavePath(requestId, 'approve'), {}),
    declineLeave: ({ requestId, reason }) =>
      call(leavePath(requestId, 'decline'), { reason }),
    getEmployee: (employeeId) =>
      call(`/hr/api/people/${encodeURIComponent(employeeId)}`),
    previewLeave: ({ leaveType, startDate, endDate }) =>
      call(query('/hr/api/leave/preview', { leaveType, startDate, endDate })),
    submitLeave: (form) => call('/hr/api/leave', form),
    previewShift: (form) => call(query('/hr/api/shifts/preview', form)),
    addShift: (form) => call('/hr/api/shifts', form),
    onChange,
    leaveForm: createValue<LeaveForm | null>(null),
    shiftForm: createValue<ShiftForm | null>(null),
    currentEmployeeId: createValue<string | null>(null),
  }
}

export type { HrClient, LeaveForm, ShiftForm, Value }

export { createHrClient }

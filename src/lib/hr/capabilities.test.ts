import { describe, expect, test, vi } from 'vitest'

import type { HrClient } from './client.ts'
import type { EmployeeDetails } from './schema.ts'

import { createCapabilities } from './capabilities.ts'
import { createHrClient } from './client.ts'
import {
  APPROVALS,
  DASHBOARD_WIDGET,
  EMPLOYEE_PANEL,
  LEAVE_CHECKS,
  SHIFT_CHECKS,
} from './surface-info.ts'

const SURFACES = [
  LEAVE_CHECKS,
  SHIFT_CHECKS,
  DASHBOARD_WIDGET,
  APPROVALS,
  EMPLOYEE_PANEL,
]

const capabilities = createCapabilities(createHrClient(vi.fn()))

const EMPLOYEE: EmployeeDetails = {
  id: 'emp_1',
  name: 'Tidepool',
  jobTitle: 'Cook',
  siteId: 'harbour',
  siteName: 'Harbour Street',
  managerId: 'emp_2',
  managerName: 'M',
  employmentType: 'full_time',
  startDate: '2024-01-01',
  email: 'a@b.example',
  phone: '1',
  balances: null,
  upcomingLeave: [],
  hoursThisWeek: null,
}

describe('capabilities', () => {
  test('every outputSample matches its output schema', () => {
    for (const capability of Object.values(capabilities)) {
      const parsed = capability.outputSchema.safeParse(capability.outputSample)
      expect(parsed.success, capability.id).toBe(true)
    }
  })

  test('ids are the ones Features are built against', () => {
    expect(Object.values(capabilities).map((c) => c.id)).toEqual([
      'watchDraftLeaveRequest',
      'watchDraftShift',
      'listLeaveRequests',
      'listWhoIsAway',
      'watchCurrentEmployee',
      'approveLeave',
      'declineLeave',
      'openEmployee',
    ])
  })

  test('each Surface has three suggested prompts and a stable key', () => {
    expect(SURFACES.map((s) => s.key)).toEqual([
      'hr-leave-checks',
      'hr-shift-checks',
      'hr-dashboard-widget',
      'hr-approvals',
      'hr-employee-panel',
    ])
    for (const surface of SURFACES) {
      expect(surface.promptList).toHaveLength(3)
    }
  })

  test('the draft samples trip the checks a Feature will make', () => {
    const leave = capabilities.watchDraftLeaveRequest.outputSample
    expect(leave?.balance?.after).toBeLessThan(0)
    expect(leave?.teammatesAway.length).toBeGreaterThanOrEqual(2)
    const shift = capabilities.watchDraftShift.outputSample
    expect(shift?.restHoursBefore).toBeLessThan(shift?.rules.minRestHours ?? 0)
    expect(shift?.weekHoursWithThis).toBeGreaterThan(
      shift?.rules.ordinaryWeekHours ?? 0,
    )
  })

  test('watchDraftLeaveRequest follows the form, and null when it closes', async () => {
    const real = createHrClient(vi.fn())
    const previewLeave = vi.fn(async (form: { startDate: string }) => ({
      leaveType: 'annual' as const,
      startDate: form.startDate || null,
      endDate: null,
      workingDays: 0,
      noticeDays: null,
      balance: null,
      teammatesAway: [],
    }))
    const client: HrClient = {
      ...real,
      onChange: () => () => {},
      previewLeave,
    }
    const emitted: unknown[] = []
    const stop = await createCapabilities(
      client,
    ).watchDraftLeaveRequest.implementation((value) => emitted.push(value), {})
    expect(emitted).toEqual([null])
    client.leaveForm.set({
      leaveType: 'annual',
      startDate: '2027-03-01',
      endDate: '',
      note: 'Hi',
    })
    await vi.waitFor(() => expect(emitted).toHaveLength(2))
    expect(emitted[1]).toMatchObject({ startDate: '2027-03-01', note: 'Hi' })
    client.leaveForm.set(null)
    await vi.waitFor(() => expect(emitted).toHaveLength(3))
    expect(emitted[2]).toBeNull()
    stop()
  })

  test('watchCurrentEmployee gives a Feature no email or phone', async () => {
    const real = createHrClient(vi.fn())
    const client: HrClient = {
      ...real,
      onChange: () => () => {},
      getEmployee: async () => EMPLOYEE,
    }
    client.currentEmployeeId.set('emp_1')
    const emitted: unknown[] = []
    const stop = await createCapabilities(
      client,
    ).watchCurrentEmployee.implementation((value) => emitted.push(value), {})
    expect(emitted[0]).not.toHaveProperty('email')
    expect(emitted[0]).not.toHaveProperty('phone')
    expect(
      capabilities.watchCurrentEmployee.outputSchema.safeParse(emitted[0])
        .success,
    ).toBe(true)
    stop()
  })

  test('openEmployee checks the person, then opens their page', async () => {
    const openPage = vi.fn(async () => {})
    const client = {
      getEmployee: async () => EMPLOYEE,
    } as unknown as HrClient
    const result = await createCapabilities(
      client,
      openPage,
    ).openEmployee.implementation({ employeeId: 'emp_1' })
    expect(result).toEqual({ id: 'emp_1', name: 'Tidepool' })
    expect(openPage).toHaveBeenCalledWith('/hr/people/emp_1')
  })

  test('openEmployee opens nothing when the person is refused', async () => {
    const openPage = vi.fn(async () => {})
    const client = {
      getEmployee: async () => {
        throw new Error('There is nobody with that id.')
      },
    } as unknown as HrClient
    await expect(
      createCapabilities(client, openPage).openEmployee.implementation({
        employeeId: 'emp_x',
      }),
    ).rejects.toThrow('There is nobody')
    expect(openPage).not.toHaveBeenCalled()
  })
})

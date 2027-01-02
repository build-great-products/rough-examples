import { describe, expect, test } from 'vitest'

import type { User } from '#lib/hr/schema.ts'

import {
  addShift,
  approveLeave,
  declineLeave,
  getEmployee,
  listLeaveRequests,
  listMyShifts,
  listWhoIsAway,
  PENDING_PER_PERSON,
  previewLeave,
  previewShift,
  submitLeave,
  userFor,
  workingDays,
} from './api.ts'
import { seedFor } from './seed.ts'

// A Monday, so the seed's dates fall on known weekdays.
const NOW = new Date('2027-03-01T12:00:00.000Z')
const fresh = () => seedFor(NOW)

const NOA: User = {
  id: 'emp_noa',
  name: 'Noa Fairbairn',
  role: 'manager',
  siteId: 'harbour',
}
const IDRIS: User = {
  id: 'emp_idris',
  name: 'Idris Calloway',
  role: 'manager',
  siteId: 'millbrook',
}
const PETRA: User = {
  id: 'emp_petra',
  name: 'Petra Lindgren',
  role: 'hr',
  siteId: 'harbour',
}
const TOMAS: User = {
  id: 'emp_tomas',
  name: 'Tomás Reyna',
  role: 'staff',
  siteId: 'harbour',
}

const value = <T>(result: { ok: true; value: T } | { ok: false }) => {
  if (!result.ok) {
    throw new Error(`expected ok, got ${JSON.stringify(result)}`)
  }
  return result.value
}

const names = (rows: { employeeName: string }[]) =>
  [...new Set(rows.map((row) => row.employeeName))].sort()

describe('who is asking', () => {
  test('an unknown user is refused before anything is read', () => {
    expect(userFor(fresh(), 'emp_nobody')).toMatchObject({
      ok: false,
      status: 401,
    })
    expect(value(userFor(fresh(), 'emp_noa')).role).toBe('manager')
  })
})

describe('workingDays', () => {
  test('counts Monday to Friday, both ends included', () => {
    expect(workingDays('2027-03-05', '2027-03-08')).toBe(2)
    expect(workingDays('2027-03-06', '2027-03-07')).toBe(0)
    expect(workingDays('2027-03-01', '2027-03-12')).toBe(10)
  })
})

describe('listLeaveRequests', () => {
  test('a manager sees their own and their team’s requests, nobody else’s', () => {
    const requests = value(listLeaveRequests(fresh(), NOA, {}))
    expect(names(requests)).toEqual([
      'Bea Hollis',
      'Kit Abernathy',
      'Lena Achterberg',
      'Noa Fairbairn',
      'Oli Brennan',
      'Sione Vaka',
      'Tomás Reyna',
    ])
  })

  test('staff see only their own; HR sees everyone', () => {
    expect(names(value(listLeaveRequests(fresh(), TOMAS, {})))).toEqual([
      'Tomás Reyna',
    ])
    expect(value(listLeaveRequests(fresh(), PETRA, {}))).toHaveLength(14)
  })

  test('works out the balance after, overlaps and who can decide', () => {
    const requests = value(
      listLeaveRequests(fresh(), NOA, { status: 'pending' }),
    )
    const kit = requests.find((r) => r.employeeName === 'Kit Abernathy')
    expect(kit).toMatchObject({ workingDays: 5, balanceAfter: -3 })
    const tomas = requests.find((r) => r.employeeName === 'Tomás Reyna')
    expect(tomas).toMatchObject({ teammatesAway: 1, canDecide: true })
    const own = requests.find((r) => r.employeeName === 'Noa Fairbairn')
    expect(own?.canDecide).toBe(false)
  })

  test("'me' filters to the signed-in user", () => {
    expect(
      names(value(listLeaveRequests(fresh(), NOA, { employeeId: 'me' }))),
    ).toEqual(['Noa Fairbairn'])
  })
})

describe('listWhoIsAway', () => {
  test('shows who is away at every site, without the kind of leave', () => {
    const away = value(listWhoIsAway(fresh(), TOMAS, {}, NOW))
    expect(names(away)).toEqual([
      'Agnes Fell',
      'Lena Achterberg',
      'Yuki Tanabe',
    ])
    expect(away[0]).not.toHaveProperty('leaveType')
  })

  test('refuses a range that runs backwards or is too long', () => {
    expect(
      listWhoIsAway(fresh(), NOA, { from: '2027-03-10', to: '2027-03-01' }),
    ).toMatchObject({ status: 400 })
    expect(
      listWhoIsAway(fresh(), NOA, { from: '2027-03-01', to: '2027-12-01' }),
    ).toMatchObject({ status: 400 })
  })
})

describe('approveLeave', () => {
  test('a manager approves their team’s request and the balance drops', () => {
    const data = fresh()
    const approved = value(approveLeave(data, NOA, { requestId: 'lv_03' }))
    expect(approved).toMatchObject({
      status: 'approved',
      decidedByName: 'Noa Fairbairn',
      workingDays: 3,
    })
    expect(
      data.employees.find((e) => e.id === 'emp_tomas')?.balances?.annual,
    ).toBe(5)
  })

  test('nobody can approve their own leave', () => {
    const data = fresh()
    expect(approveLeave(data, NOA, { requestId: 'lv_05' })).toEqual({
      ok: false,
      status: 403,
      error:
        'You can’t decide your own leave. Petra Lindgren (your manager) or HR can.',
    })
    expect(data.leave.find((l) => l.id === 'lv_05')?.status).toBe('pending')
  })

  test('a request from another team answers as if it did not exist', () => {
    expect(approveLeave(fresh(), NOA, { requestId: 'lv_12' })).toMatchObject({
      status: 404,
    })
    expect(
      value(approveLeave(fresh(), IDRIS, { requestId: 'lv_12' })).status,
    ).toBe('approved')
  })

  test('HR can approve anyone’s, and staff nobody’s', () => {
    expect(
      value(approveLeave(fresh(), PETRA, { requestId: 'lv_12' })).status,
    ).toBe('approved')
    expect(approveLeave(fresh(), TOMAS, { requestId: 'lv_04' })).toMatchObject({
      status: 404,
    })
  })

  test('refuses when the balance is too small, and says by how much', () => {
    const data = fresh()
    expect(approveLeave(data, NOA, { requestId: 'lv_04' })).toEqual({
      ok: false,
      status: 409,
      error:
        'Kit Abernathy has 2 days of annual leave left, and this request needs 5.',
    })
    expect(data.leave.find((l) => l.id === 'lv_04')?.status).toBe('pending')
  })

  test('refuses a request that was already decided', () => {
    expect(approveLeave(fresh(), NOA, { requestId: 'lv_02' })).toMatchObject({
      status: 409,
      error: 'This request was already approved.',
    })
  })

  test('unpaid leave needs no balance', () => {
    expect(
      value(approveLeave(fresh(), NOA, { requestId: 'lv_06' })).status,
    ).toBe('approved')
  })
})

describe('declineLeave', () => {
  test('needs a reason, and keeps it', () => {
    expect(declineLeave(fresh(), NOA, { requestId: 'lv_04' })).toMatchObject({
      status: 400,
    })
    const declined = value(
      declineLeave(fresh(), NOA, {
        requestId: 'lv_04',
        reason: ' Not enough leave. ',
      }),
    )
    expect(declined).toMatchObject({
      status: 'declined',
      declineReason: 'Not enough leave.',
      balanceAfter: null,
    })
  })

  test('follows the same rules as approving', () => {
    expect(
      declineLeave(fresh(), NOA, { requestId: 'lv_05', reason: 'x' }),
    ).toMatchObject({
      status: 403,
    })
  })
})

describe('previewLeave', () => {
  test('works out days, notice, balance and teammates away', () => {
    const draft = value(
      previewLeave(
        fresh(),
        NOA,
        { leaveType: 'annual', startDate: '2027-03-11', endDate: '2027-03-15' },
        NOW,
      ),
    )
    expect(draft).toMatchObject({
      workingDays: 3,
      noticeDays: 10,
      balance: { available: 12.5, pending: 3, after: 6.5 },
    })
    expect(draft.teammatesAway.map((t) => t.employeeName)).toEqual([
      'Bea Hollis',
    ])
  })

  test('handles a half-filled form', () => {
    const draft = value(
      previewLeave(
        fresh(),
        NOA,
        { leaveType: 'unpaid', startDate: '2027-03-11' },
        NOW,
      ),
    )
    expect(draft).toMatchObject({
      endDate: null,
      workingDays: 0,
      balance: null,
      teammatesAway: [],
    })
    expect(
      value(
        previewLeave(
          fresh(),
          NOA,
          {
            leaveType: 'annual',
            startDate: '2027-03-11',
            endDate: '2027-03-09',
          },
          NOW,
        ),
      ).workingDays,
    ).toBe(0)
  })
})

describe('submitLeave', () => {
  test('adds a pending request for the signed-in user', () => {
    const data = fresh()
    const created = value(
      submitLeave(
        data,
        NOA,
        {
          leaveType: 'personal',
          startDate: '2027-03-03',
          endDate: '2027-03-03',
          note: '',
        },
        NOW,
      ),
    )
    expect(created).toMatchObject({
      employeeName: 'Noa Fairbairn',
      status: 'pending',
      workingDays: 1,
    })
  })

  test('refuses dates with no weekday, or in the wrong order', () => {
    const input = { leaveType: 'annual', note: '' }
    expect(
      submitLeave(fresh(), NOA, {
        ...input,
        startDate: '2027-03-06',
        endDate: '2027-03-07',
      }),
    ).toMatchObject({ status: 400 })
    expect(
      submitLeave(fresh(), NOA, {
        ...input,
        startDate: '2027-03-09',
        endDate: '2027-03-08',
      }),
    ).toMatchObject({ status: 400 })
  })

  test('keeps at most a few pending requests per person', () => {
    const data = fresh()
    for (let index = 0; index < PENDING_PER_PERSON + 5; index += 1) {
      submitLeave(
        data,
        NOA,
        {
          leaveType: 'unpaid',
          startDate: '2027-04-05',
          endDate: '2027-04-05',
          note: `${index}`,
        },
        new Date(NOW.getTime() + index * 1000),
      )
    }
    const pending = data.leave.filter(
      (l) => l.employeeId === 'emp_noa' && l.status === 'pending',
    )
    expect(pending).toHaveLength(PENDING_PER_PERSON)
  })
})

describe('shifts', () => {
  test('previewShift finds a short rest after yesterday’s late finish', () => {
    const draft = value(
      previewShift(fresh(), NOA, {
        date: '2027-03-01',
        startTime: '07:00',
        endTime: '15:00',
        breakMinutes: 0,
      }),
    )
    expect(draft).toMatchObject({
      spanHours: 8,
      paidHours: 8,
      restHoursBefore: 8,
      endsNextDay: false,
      rules: { minRestHours: 10 },
    })
  })

  test('previewShift counts late hours on a shift past midnight', () => {
    const draft = value(
      previewShift(fresh(), NOA, {
        date: '2027-03-02',
        startTime: '18:00',
        endTime: '02:00',
        breakMinutes: 30,
      }),
    )
    expect(draft).toMatchObject({
      spanHours: 8,
      paidHours: 7.5,
      endsNextDay: true,
      lateHours: 4,
    })
  })

  test('previewShift is empty until there is a date and times', () => {
    expect(value(previewShift(fresh(), NOA, {}))).toMatchObject({
      date: null,
      paidHours: 0,
      restHoursBefore: null,
    })
  })

  test('addShift logs for the signed-in user and refuses silly lengths', () => {
    const data = fresh()
    const shift = value(
      addShift(
        data,
        NOA,
        {
          date: '2027-03-01',
          startTime: '07:00',
          endTime: '15:30',
          breakMinutes: 30,
        },
        NOW,
      ),
    )
    expect(shift.paidHours).toBe(8)
    expect(
      value(listMyShifts(data, NOA, '2027-03-01')).map((s) => s.id),
    ).toContain(shift.id)
    expect(
      addShift(
        data,
        NOA,
        {
          date: '2027-03-01',
          startTime: '06:00',
          endTime: '23:00',
          breakMinutes: 0,
        },
        NOW,
      ),
    ).toMatchObject({ status: 400 })
  })
})

describe('getEmployee', () => {
  test('a manager sees everything about their team', () => {
    const tomas = value(getEmployee(fresh(), NOA, 'emp_tomas', NOW))
    expect(tomas.balances).toEqual({ annual: 8, personal: 4 })
    expect(tomas.upcomingLeave[0]).toMatchObject({
      status: 'pending',
      leaveType: 'annual',
    })
    expect(tomas.hoursThisWeek).not.toBeNull()
  })

  test('for anyone else, only when they are away, not why', () => {
    const mara = value(getEmployee(fresh(), NOA, 'emp_mara', NOW))
    expect(mara).toMatchObject({ balances: null, hoursThisWeek: null })
    expect(mara.upcomingLeave).toEqual([
      expect.objectContaining({ status: 'approved', leaveType: null }),
    ])
  })
})

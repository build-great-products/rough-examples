import type {
  EmploymentType,
  LeaveStatus,
  LeaveType,
  Role,
  SiteId,
} from '#lib/hr/schema.ts'

// Made-up records for the HR app: Brambleway, an invented company that runs
// three cafe kitchens, and its invented staff. No real companies or people.
// Dates are relative to the day the store is seeded, so "away today" and
// "next week" stay true.

type StoredEmployee = {
  id: string
  name: string
  jobTitle: string
  siteId: SiteId
  role: Role
  managerId: string | null
  employmentType: EmploymentType
  startDate: string
  // Days left, with approved leave already taken off. Null for casual
  // staff, who get no paid leave.
  balances: { annual: number; personal: number } | null
}

type StoredLeave = {
  id: string
  employeeId: string
  leaveType: LeaveType
  startDate: string
  endDate: string
  status: LeaveStatus
  note: string
  createdAt: string
  decidedById: string | null
  declineReason: string | null
}

type StoredShift = {
  id: string
  employeeId: string
  date: string
  startTime: string
  endTime: string
  breakMinutes: number
}

type Data = {
  seededOn: string
  employees: StoredEmployee[]
  leave: StoredLeave[]
  shifts: StoredShift[]
}

const SITES: Record<SiteId, string> = {
  harbour: 'Harbour Street',
  millbrook: 'Millbrook',
  quarry: 'Quarry Lane',
}

// The signed-in user on examples.rough.app: every visitor is Noa, the head
// chef who manages the Harbour Street team.
const VISITOR_ID = 'emp_noa'

type Row = [
  id: string,
  name: string,
  jobTitle: string,
  siteId: SiteId,
  role: Role,
  managerId: string | null,
  employmentType: EmploymentType,
  startDate: string,
  annual: number | null,
  personal: number | null,
]

const EMPLOYEES: Row[] = [
  [
    'emp_petra',
    'Petra Lindgren',
    'People and operations lead',
    'harbour',
    'hr',
    null,
    'full_time',
    '2019-02-04',
    14,
    6,
  ],
  [
    'emp_noa',
    'Noa Fairbairn',
    'Head chef',
    'harbour',
    'manager',
    'emp_petra',
    'full_time',
    '2020-03-16',
    12.5,
    6,
  ],
  [
    'emp_tomas',
    'Tomás Reyna',
    'Sous chef',
    'harbour',
    'staff',
    'emp_noa',
    'full_time',
    '2021-08-02',
    8,
    4,
  ],
  [
    'emp_bea',
    'Bea Hollis',
    'Cook',
    'harbour',
    'staff',
    'emp_noa',
    'full_time',
    '2023-02-13',
    6,
    7,
  ],
  [
    'emp_lena',
    'Lena Achterberg',
    'Front of house lead',
    'harbour',
    'staff',
    'emp_noa',
    'full_time',
    '2019-11-04',
    15,
    2,
  ],
  [
    'emp_kit',
    'Kit Abernathy',
    'Barista',
    'harbour',
    'staff',
    'emp_noa',
    'part_time',
    '2024-05-06',
    2,
    3,
  ],
  [
    'emp_sione',
    'Sione Vaka',
    'Kitchen hand',
    'harbour',
    'staff',
    'emp_noa',
    'casual',
    '2025-09-01',
    null,
    null,
  ],
  [
    'emp_oli',
    'Oli Brennan',
    'Barista',
    'harbour',
    'staff',
    'emp_noa',
    'casual',
    '2026-02-09',
    null,
    null,
  ],
  [
    'emp_idris',
    'Idris Calloway',
    'Site manager',
    'millbrook',
    'manager',
    'emp_petra',
    'full_time',
    '2020-06-01',
    10,
    5,
  ],
  [
    'emp_mara',
    'Mara Quist',
    'Cook',
    'millbrook',
    'staff',
    'emp_idris',
    'full_time',
    '2022-04-11',
    9,
    5,
  ],
  [
    'emp_yuki',
    'Yuki Tanabe',
    'Cook',
    'millbrook',
    'staff',
    'emp_idris',
    'part_time',
    '2023-09-18',
    4,
    4,
  ],
  [
    'emp_hamish',
    'Hamish Orr',
    'Barista',
    'millbrook',
    'staff',
    'emp_idris',
    'casual',
    '2025-03-03',
    null,
    null,
  ],
  [
    'emp_june',
    'June Okonkwo',
    'Site manager',
    'quarry',
    'manager',
    'emp_petra',
    'full_time',
    '2021-01-11',
    11,
    6,
  ],
  [
    'emp_agnes',
    'Agnes Fell',
    'Baker',
    'quarry',
    'staff',
    'emp_june',
    'full_time',
    '2018-07-23',
    20,
    8,
  ],
  [
    'emp_marco',
    'Marco Bellini',
    'Pastry cook',
    'quarry',
    'staff',
    'emp_june',
    'full_time',
    '2024-10-07',
    5,
    5,
  ],
  [
    'emp_femi',
    'Femi Adebayo',
    'Kitchen hand',
    'quarry',
    'staff',
    'emp_june',
    'casual',
    '2026-05-18',
    null,
    null,
  ],
]

// [employee, type, start in days from today, end in days, status,
//  decided by, created days ago, note, decline reason]
type LeaveRow = [
  employeeId: string,
  leaveType: LeaveType,
  start: number,
  end: number,
  status: LeaveStatus,
  decidedById: string | null,
  createdAgo: number,
  note: string,
  declineReason?: string,
]

const LEAVE: LeaveRow[] = [
  ['emp_lena', 'personal', -2, 2, 'approved', 'emp_noa', 2, 'Flu.'],
  ['emp_bea', 'annual', 9, 15, 'approved', 'emp_noa', 20, 'Visiting family.'],
  ['emp_tomas', 'annual', 10, 14, 'pending', null, 2, 'My sister’s wedding.'],
  ['emp_kit', 'annual', 16, 22, 'pending', null, 1, 'A trip home.'],
  ['emp_noa', 'annual', 30, 34, 'pending', null, 4, ''],
  ['emp_sione', 'unpaid', 5, 6, 'pending', null, 1, 'Moving house.'],
  [
    'emp_oli',
    'unpaid',
    -20,
    -18,
    'declined',
    'emp_noa',
    30,
    'Festival weekend.',
    'We are short that weekend. Can you swap with Kit?',
  ],
  ['emp_tomas', 'personal', -40, -39, 'approved', 'emp_noa', 40, 'Dentist.'],
  [
    'emp_noa',
    'annual',
    -60,
    -56,
    'approved',
    'emp_petra',
    80,
    'Long weekend away.',
  ],
  ['emp_mara', 'annual', 1, 7, 'approved', 'emp_idris', 25, ''],
  ['emp_yuki', 'personal', -1, 1, 'approved', 'emp_idris', 1, ''],
  ['emp_hamish', 'unpaid', 12, 13, 'pending', null, 3, ''],
  ['emp_agnes', 'annual', -3, 4, 'approved', 'emp_june', 35, 'Summer break.'],
  ['emp_marco', 'annual', 20, 24, 'pending', null, 2, ''],
]

// Noa's recent shifts: [days ago, start, end, break minutes]. The last one
// ends late, so a shift starting early today breaks the rest rule.
const NOA_SHIFTS: [number, string, string, number][] = [
  [5, '06:30', '15:00', 30],
  [4, '06:30', '15:30', 30],
  [3, '10:00', '18:30', 30],
  [2, '10:00', '19:00', 30],
  [1, '14:00', '23:00', 30],
]

const isoDate = (date: Date): string => date.toISOString().slice(0, 10)

const addDays = (date: Date, days: number): Date =>
  new Date(date.getTime() + days * 86_400_000)

const seedFor = (today: Date): Data => {
  const noon = new Date(`${isoDate(today)}T12:00:00.000Z`)
  const day = (offset: number) => isoDate(addDays(noon, offset))

  const shifts: StoredShift[] = NOA_SHIFTS.map(
    ([ago, startTime, endTime, breakMinutes], index) => ({
      id: `shf_noa${index + 1}`,
      employeeId: VISITOR_ID,
      date: day(-ago),
      startTime,
      endTime,
      breakMinutes,
    }),
  )
  // Everyone else gets a plain pattern over the last six days.
  EMPLOYEES.forEach(([id, , , , role, , employmentType], index) => {
    if (id === VISITOR_ID || role === 'hr') {
      return
    }
    for (let ago = 1; ago <= 6; ago += 1) {
      if ((index + ago) % 3 === 0) {
        continue
      }
      const start = 6 + (index % 4) * 2
      const length = employmentType === 'casual' ? 5 : 8
      shifts.push({
        id: `shf_${id.slice(4)}${ago}`,
        employeeId: id,
        date: day(-ago),
        startTime: `${String(start).padStart(2, '0')}:00`,
        endTime: `${String(start + length).padStart(2, '0')}:30`,
        breakMinutes: 30,
      })
    }
  })

  return {
    seededOn: isoDate(today),
    employees: EMPLOYEES.map(
      ([
        id,
        name,
        jobTitle,
        siteId,
        role,
        managerId,
        employmentType,
        startDate,
        annual,
        personal,
      ]) => ({
        id,
        name,
        jobTitle,
        siteId,
        role,
        managerId,
        employmentType,
        startDate,
        balances:
          annual === null || personal === null ? null : { annual, personal },
      }),
    ),
    leave: LEAVE.map(
      (
        [
          employeeId,
          leaveType,
          start,
          end,
          status,
          decidedById,
          createdAgo,
          note,
          declineReason,
        ],
        index,
      ) => ({
        id: `lv_${String(index + 1).padStart(2, '0')}`,
        employeeId,
        leaveType,
        startDate: day(start),
        endDate: day(end),
        status,
        note,
        createdAt: addDays(noon, -createdAgo).toISOString(),
        decidedById,
        declineReason: declineReason ?? null,
      }),
    ),
    shifts,
  }
}

export type { Data, StoredEmployee, StoredLeave, StoredShift }

export { addDays, isoDate, SITES, seedFor, VISITOR_ID }

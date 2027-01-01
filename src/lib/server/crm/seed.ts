import type { ContactDetails, Role, Stage } from '#lib/crm/schema.ts'

// Made-up records for the CRM: Quillfeather, an invented company that sells
// booking software, and its invented customers. No real companies or
// people. Dates are relative to the day the store is seeded, so "closing
// this month" and "stuck for three weeks" stay true.

type StoredUser = { id: string; name: string; role: Role }

type StoredAccount = {
  id: string
  name: string
  industry: string
  city: string
  ownerId: string
  contacts: ContactDetails[]
}

type StoredDeal = {
  id: string
  name: string
  accountId: string
  amount: number
  stage: Stage
  ownerId: string
  expectedCloseDate: string
  stageEnteredAt: string
}

type StoredNote = {
  id: string
  accountId: string
  authorId: string
  body: string
  createdAt: string
}

type Data = {
  seededOn: string
  users: StoredUser[]
  accounts: StoredAccount[]
  deals: StoredDeal[]
  notes: StoredNote[]
}

// The signed-in user on examples.rough.app: every visitor is Maya.
const VISITOR_ID = 'usr_maya'

const USERS: StoredUser[] = [
  { id: 'usr_maya', name: 'Maya Okafor', role: 'rep' },
  { id: 'usr_theo', name: 'Theo Lindqvist', role: 'rep' },
  { id: 'usr_sam', name: 'Sam Whitlock', role: 'rep' },
  { id: 'usr_priya', name: 'Priya Raman', role: 'manager' },
  { id: 'usr_jo', name: 'Jo Bennett', role: 'viewer' },
]

const contact = (
  id: string,
  name: string,
  title: string,
  domain: string,
): ContactDetails => ({
  id,
  name,
  title,
  email: `${name.split(' ')[0]?.toLowerCase()}@${domain}.example`,
  phone: `+1 555 01${id.slice(-2)}`,
})

const ACCOUNTS: StoredAccount[] = [
  {
    id: 'acc_marrow',
    name: 'Marrow & Finch Bakeries',
    industry: 'Food and drink',
    city: 'Portland',
    ownerId: 'usr_maya',
    contacts: [
      contact('con_01', 'Hattie Marrow', 'Founder', 'marrowfinch'),
      contact('con_02', 'Dev Anand', 'Operations lead', 'marrowfinch'),
    ],
  },
  {
    id: 'acc_tidepool',
    name: 'Tidepool Swim Schools',
    industry: 'Education',
    city: 'San Diego',
    ownerId: 'usr_maya',
    contacts: [
      contact('con_03', 'Rosa Delgado', 'Head of programs', 'tidepool'),
      contact('con_04', 'Kit Nakamura', 'Finance manager', 'tidepool'),
    ],
  },
  {
    id: 'acc_juniper',
    name: 'Juniper Hollow Vets',
    industry: 'Healthcare',
    city: 'Boulder',
    ownerId: 'usr_theo',
    contacts: [
      contact('con_05', 'Dr. Amara Cole', 'Practice owner', 'juniperhollow'),
    ],
  },
  {
    id: 'acc_copperleaf',
    name: 'Copperleaf Climbing Gyms',
    industry: 'Fitness',
    city: 'Denver',
    ownerId: 'usr_maya',
    contacts: [
      contact('con_06', 'Jonah Pike', 'General manager', 'copperleaf'),
      contact('con_07', 'Lena Vogt', 'Front desk lead', 'copperleaf'),
    ],
  },
  {
    id: 'acc_saltmarsh',
    name: 'Saltmarsh Kayak Tours',
    industry: 'Travel',
    city: 'Charleston',
    ownerId: 'usr_sam',
    contacts: [contact('con_08', 'Bea Thornton', 'Owner', 'saltmarsh')],
  },
  {
    id: 'acc_bluebell',
    name: 'Bluebell Dental Group',
    industry: 'Healthcare',
    city: 'Columbus',
    ownerId: 'usr_theo',
    contacts: [
      contact('con_09', 'Omar Haddad', 'Practice manager', 'bluebell'),
      contact('con_10', 'Grace Lin', 'IT contractor', 'bluebell'),
    ],
  },
  {
    id: 'acc_ironbark',
    name: 'Ironbark Pottery Studio',
    industry: 'Arts',
    city: 'Asheville',
    ownerId: 'usr_sam',
    contacts: [contact('con_11', 'Wren Ashby', 'Studio owner', 'ironbark')],
  },
  {
    id: 'acc_lantern',
    name: 'Lantern Row Hostels',
    industry: 'Travel',
    city: 'Savannah',
    ownerId: 'usr_maya',
    contacts: [
      contact('con_12', 'Felix Adeyemi', 'Director', 'lanternrow'),
      contact('con_13', 'Ines Moreau', 'Revenue manager', 'lanternrow'),
    ],
  },
  {
    id: 'acc_wrenfield',
    name: 'Wrenfield Bike Repair',
    industry: 'Retail',
    city: 'Madison',
    ownerId: 'usr_theo',
    contacts: [contact('con_14', 'Cal Brennan', 'Owner', 'wrenfield')],
  },
  {
    id: 'acc_pebble',
    name: 'Pebblestone Music Lessons',
    industry: 'Education',
    city: 'Nashville',
    ownerId: 'usr_sam',
    contacts: [
      contact('con_15', 'Tess Okonkwo', 'Head teacher', 'pebblestone'),
      contact('con_16', 'Ruben Salas', 'Office manager', 'pebblestone'),
    ],
  },
  {
    id: 'acc_nettle',
    name: 'Nettle Yoga Collective',
    industry: 'Fitness',
    city: 'Burlington',
    ownerId: 'usr_maya',
    contacts: [contact('con_17', 'Sunny Park', 'Co-founder', 'nettleyoga')],
  },
  {
    id: 'acc_harbour',
    name: 'Harbourlight Escape Rooms',
    industry: 'Entertainment',
    city: 'Providence',
    ownerId: 'usr_priya',
    contacts: [
      contact('con_18', 'Milo Grant', 'Owner', 'harbourlight'),
      contact('con_19', 'Ada Voss', 'Bookings lead', 'harbourlight'),
    ],
  },
]

// [id, name, account, amount, stage, owner, close in N days, in stage for N days]
// biome-ignore format: one deal per line reads as a table
const DEALS: [string, string, string, number, Stage, string, number, number][] = [
  ['deal_01', 'Online ordering, 3 shops', 'acc_marrow', 14400, 'proposal', 'usr_maya', 12, 9],
  ['deal_02', 'Class booking rollout', 'acc_tidepool', 22800, 'negotiation', 'usr_maya', 6, 4],
  ['deal_03', 'Summer camp add-on', 'acc_tidepool', 6000, 'qualified', 'usr_maya', 40, 26],
  ['deal_04', 'Appointment reminders', 'acc_juniper', 9600, 'proposal', 'usr_theo', 18, 31],
  ['deal_05', 'Memberships and day passes', 'acc_copperleaf', 31200, 'negotiation', 'usr_maya', 21, 12],
  ['deal_06', 'Second location', 'acc_copperleaf', 12000, 'lead', 'usr_maya', 75, 3],
  ['deal_07', 'Tour booking site', 'acc_saltmarsh', 7200, 'qualified', 'usr_sam', 30, 15],
  ['deal_08', 'Four practices, one calendar', 'acc_bluebell', 48000, 'negotiation', 'usr_theo', 9, 22],
  ['deal_09', 'Workshop sign-ups', 'acc_ironbark', 3600, 'won', 'usr_sam', -14, 14],
  ['deal_10', 'Bed booking and deposits', 'acc_lantern', 26400, 'proposal', 'usr_maya', 27, 18],
  ['deal_11', 'Walk-in queue', 'acc_wrenfield', 4800, 'lost', 'usr_theo', -20, 20],
  ['deal_12', 'Lesson scheduling', 'acc_pebble', 10800, 'qualified', 'usr_sam', 35, 41],
  ['deal_13', 'Studio timetable', 'acc_nettle', 5400, 'lead', 'usr_maya', 60, 6],
  ['deal_14', 'Group bookings', 'acc_harbour', 15600, 'proposal', 'usr_priya', 15, 11],
  ['deal_15', 'Gift vouchers', 'acc_harbour', 4200, 'won', 'usr_priya', -5, 5],
  ['deal_16', 'Wholesale portal', 'acc_marrow', 8400, 'lost', 'usr_maya', -30, 30],
  ['deal_17', 'Recitals ticketing', 'acc_pebble', 6600, 'lead', 'usr_sam', 90, 2],
  ['deal_18', 'Vet house calls', 'acc_juniper', 7800, 'won', 'usr_theo', -9, 9],
  ['deal_19', 'Private lessons', 'acc_tidepool', 9000, 'won', 'usr_maya', -3, 3],
  ['deal_20', 'Kayak rentals', 'acc_saltmarsh', 5100, 'lead', 'usr_sam', 50, 19],
]

// [account, author, days ago, body]
// biome-ignore format: one note per line reads as a table
const NOTES: [string, string, number, string][] = [
  ['acc_tidepool', 'usr_maya', 1, 'Kit wants the contract to start on the first of next month. Sent the revised order form.'],
  ['acc_tidepool', 'usr_maya', 8, 'Demo with Rosa and two instructors went well. Main worry is moving the waitlist over.'],
  ['acc_copperleaf', 'usr_maya', 3, 'Jonah asked for a quote that covers the second gym too. Split it into its own deal.'],
  ['acc_copperleaf', 'usr_priya', 12, 'Approved the 10% multi-site discount if they sign this quarter.'],
  ['acc_bluebell', 'usr_theo', 5, 'Grace needs a security questionnaire before legal will look at it.'],
  ['acc_marrow', 'usr_maya', 16, 'Hattie is comparing us with a plugin for their current site. Price is close, she likes our reminders.'],
  ['acc_lantern', 'usr_maya', 20, 'Ines sent their occupancy numbers. Proposal is based on 140 beds.'],
  ['acc_juniper', 'usr_theo', 33, 'Waiting on Dr. Cole to come back from leave.'],
  ['acc_harbour', 'usr_priya', 2, 'Milo signed for vouchers. Group bookings next.'],
  ['acc_pebble', 'usr_sam', 44, 'Tess is keen, Ruben controls the budget. No reply since the call.'],
]

const isoDate = (date: Date): string => date.toISOString().slice(0, 10)

const addDays = (date: Date, days: number): Date =>
  new Date(date.getTime() + days * 86_400_000)

const seedFor = (today: Date): Data => {
  const noon = new Date(`${isoDate(today)}T12:00:00.000Z`)
  return {
    seededOn: isoDate(today),
    users: USERS.map((user) => ({ ...user })),
    accounts: ACCOUNTS.map((account) => ({
      ...account,
      contacts: account.contacts.map((entry) => ({ ...entry })),
    })),
    deals: DEALS.map(
      ([id, name, accountId, amount, stage, ownerId, closeIn, inStage]) => ({
        id,
        name,
        accountId,
        amount,
        stage,
        ownerId,
        expectedCloseDate: isoDate(addDays(noon, closeIn)),
        stageEnteredAt: isoDate(addDays(noon, -inStage)),
      }),
    ),
    notes: NOTES.map(([accountId, authorId, daysAgo, body], index) => ({
      id: `note_${String(index + 1).padStart(2, '0')}`,
      accountId,
      authorId,
      body,
      createdAt: addDays(noon, -daysAgo).toISOString(),
    })),
  }
}

export type { Data, StoredAccount, StoredDeal, StoredNote, StoredUser }

export { addDays, isoDate, seedFor, VISITOR_ID }

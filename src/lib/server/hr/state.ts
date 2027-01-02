import type { User } from '#lib/hr/schema.ts'
import type { Result } from './api.ts'
import type { Data } from './seed.ts'

import { userFor } from './api.ts'
import { isoDate, seedFor, VISITOR_ID } from './seed.ts'

// The HR data every visitor shares, in this Worker isolate's memory. It goes
// back to the seed on a deploy, when the isolate idles, and at the start of
// each day (UTC), so the seed's relative dates stay true. Created on the
// first request: a Worker's clock only runs inside one.

let data: Data | undefined
// Bumped on every change, so pages and Subscriptions know to reload.
let version = 0

const getData = (now: Date = new Date()): Data => {
  if (data === undefined || data.seededOn !== isoDate(now)) {
    data = seedFor(now)
    version += 1
  }
  return data
}

const getVersion = (): number => version

const changed = (): void => {
  version += 1
}

// There is no sign-in: every visitor is Noa Fairbairn, the head chef who
// manages the Harbour Street team. A real app reads the user from its
// session here.
const currentUser = (store: Data): Result<User> => userFor(store, VISITOR_ID)

export { changed, currentUser, getData, getVersion }

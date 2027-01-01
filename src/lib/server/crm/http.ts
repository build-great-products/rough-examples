import type { User } from '#lib/crm/schema.ts'
import type { Result } from './api.ts'
import type { Data } from './seed.ts'

import { changed, currentUser, getData } from './state.ts'

// The thin HTTP layer over api.ts, shared by the routes under
// src/routes/crm/api. Errors answer { error } with a message a Feature can
// show the user.

const NO_STORE = { 'Cache-Control': 'no-store' }

const respond = <T>(result: Result<T>): Response =>
  result.ok
    ? Response.json(result.value, { headers: NO_STORE })
    : Response.json(
        { error: result.error },
        { status: result.status, headers: NO_STORE },
      )

// Runs a call as the signed-in user, or answers 401.
const asUser = <T>(call: (data: Data, user: User) => Result<T>): Response => {
  const data = getData()
  const user = currentUser(data)
  return respond(user.ok ? call(data, user.value) : user)
}

// The same for a change: bumps the version when it worked.
const changeAsUser = <T>(
  call: (data: Data, user: User) => Result<T>,
): Response =>
  asUser((data, user) => {
    const result = call(data, user)
    if (result.ok) {
      changed()
    }
    return result
  })

// Query parameters as filter input; empty ones count as left out.
const queryInput = (url: URL): Record<string, string> =>
  Object.fromEntries(
    [...url.searchParams.entries()].filter(([, value]) => value !== ''),
  )

// A request's JSON body, or undefined when it is missing, not JSON, or
// over 4 KB.
const readJson = async (request: Request): Promise<unknown> => {
  const text = await request.text()
  if (text.length > 4096) {
    return undefined
  }
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

export { asUser, changeAsUser, queryInput, readJson }

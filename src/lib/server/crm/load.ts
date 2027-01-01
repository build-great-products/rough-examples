import { error } from '@sveltejs/kit'

import type { User } from '#lib/crm/schema.ts'
import type { Result } from './api.ts'
import type { Data } from './seed.ts'

import { currentUser, getData } from './state.ts'

// For the pages' load functions: runs an API call as the signed-in user, the
// same call the HTTP routes make, and turns a refusal into an error page.
const loadAs = <T>(call: (data: Data, user: User) => Result<T>): T => {
  const data = getData()
  const user = currentUser(data)
  const result = user.ok ? call(data, user.value) : user
  if (!result.ok) {
    error(result.status, result.error)
  }
  return result.value
}

export { loadAs }

import type {
  AccountDetails,
  AccountSummary,
  Deal,
  ListAccountsInput,
  ListDealsInput,
  MoveDealStageInput,
  Note,
  PipelineInput,
  StageTotal,
} from './schema.ts'

// The CRM's API in the browser. The pages and the Rough capabilities share
// one of these, so a change made in either tells both to reload. Plain
// TypeScript, so the capabilities test in Node with a fake fetch.

type Listener = () => void

// A value the account page sets and watchCurrentAccount follows.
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

type CrmClient = {
  listDeals: (input: ListDealsInput) => Promise<Deal[]>
  listAccounts: (input: ListAccountsInput) => Promise<AccountSummary[]>
  getAccount: (accountId: string) => Promise<AccountDetails>
  pipelineTotals: (input: PipelineInput) => Promise<StageTotal[]>
  moveDealStage: (input: MoveDealStageInput) => Promise<Deal>
  addNote: (input: { accountId: string; body: string }) => Promise<Note>
  // Calls back whenever the data may have changed: after a change from this
  // tab, or when polling sees another visitor's change.
  onChange: (listener: Listener) => () => void
  // The account the user has open, or null on other pages.
  currentAccountId: Value<string | null>
}

const POLL_MS = 10_000

const query = (path: string, input: Record<string, string | undefined>) => {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(input)) {
    if (value !== undefined) {
      params.set(name, value)
    }
  }
  const search = params.toString()
  return search === '' ? path : `${path}?${search}`
}

const createCrmClient = (
  fetcher: typeof fetch = (...args) => fetch(...args),
): CrmClient => {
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
        json?.error ?? `The CRM did not answer (${response.status})`,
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
      const next = (await call<{ version: number }>('/crm/api/version')).version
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

  return {
    listDeals: (input) => call(query('/crm/api/deals', input)),
    listAccounts: (input) => call(query('/crm/api/accounts', input)),
    getAccount: (accountId) =>
      call(`/crm/api/accounts/${encodeURIComponent(accountId)}`),
    pipelineTotals: (input) => call(query('/crm/api/pipeline', input)),
    moveDealStage: ({ dealId, stage }) =>
      call(`/crm/api/deals/${encodeURIComponent(dealId)}/stage`, { stage }),
    addNote: ({ accountId, body }) =>
      call(`/crm/api/accounts/${encodeURIComponent(accountId)}/notes`, {
        body,
      }),
    onChange,
    currentAccountId: createValue<string | null>(null),
  }
}

// The one client for the page, created in the browser on first use.
let shared: CrmClient | undefined
const crmClient = (): CrmClient => {
  shared ??= createCrmClient()
  return shared
}

export type { CrmClient, Value }

export { createCrmClient, crmClient }

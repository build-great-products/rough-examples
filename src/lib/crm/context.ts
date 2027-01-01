import { getContext, setContext } from 'svelte'

import type { RoughSession } from '#lib/rough/session.svelte.ts'
import type { CrmClient } from './client.ts'
import type { SurfaceKey } from './surface-info.ts'

// What the CRM layout hands its pages: the API client and the one Rough
// session for all three Surfaces.

type CrmContext = {
  client: CrmClient
  rough: RoughSession<SurfaceKey>
}

const KEY = Symbol('crm')

const setCrm = (context: CrmContext): void => {
  setContext(KEY, context)
}

const getCrm = (): CrmContext => getContext<CrmContext>(KEY)

export type { CrmContext }

export { getCrm, setCrm }

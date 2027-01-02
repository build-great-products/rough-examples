import { getContext, setContext } from 'svelte'

import type { RoughSession } from '#lib/rough/session.svelte.ts'
import type { HrClient } from './client.ts'
import type { SurfaceKey } from './surface-info.ts'

// What the HR layout hands its pages: the API client and the one Rough
// session for all five Surfaces.

type HrContext = {
  client: HrClient
  rough: RoughSession<SurfaceKey>
}

const KEY = Symbol('hr')

const setHr = (context: HrContext): void => {
  setContext(KEY, context)
}

const getHr = (): HrContext => getContext<HrContext>(KEY)

export type { HrContext }

export { getHr, setHr }

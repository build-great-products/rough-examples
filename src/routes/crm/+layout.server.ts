import type { LayoutServerLoad } from './$types'

import { getEnv } from '#lib/server/platform.ts'

import { loadAs } from '#lib/server/crm/load.ts'
import { publicRoughConfig } from '#lib/server/rough/identity.ts'

const load = (() => ({
  user: loadAs((_data, user) => ({ ok: true, value: user })),
  rough: publicRoughConfig(getEnv(), 'crm'),
})) satisfies LayoutServerLoad

export { load }

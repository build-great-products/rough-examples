import type { RequestHandler } from './$types'

import { getEnv } from '#lib/server/platform.ts'

import { roughTokenResponse } from '#lib/server/rough/identity.ts'

const POST: RequestHandler = ({ params }) =>
  roughTokenResponse(getEnv(), params.app)

export { POST }

import type { PublicRoughConfig } from '#lib/rough/types.ts'
import type { TokenAccount, TokenUser } from './token.ts'

import { VISITOR_ID as CRM_VISITOR_ID } from '#lib/server/crm/seed.ts'
import { VISITOR_ID as HR_VISITOR_ID } from '#lib/server/hr/seed.ts'

import { getRoughConfig, mintRoughToken } from './token.ts'

// Who the visitor is to Rough, per example app. There is no sign-in: every
// visitor is the same example user in one shared account, so everyone sees
// the same published Features. A real app takes both from its session.

type AppSlug = 'crm' | 'hr'

const IDENTITIES: Record<AppSlug, { user: TokenUser; account: TokenAccount }> =
  {
    crm: {
      user: {
        // The same user the CRM's API acts as, so Feature owners match.
        id: CRM_VISITOR_ID,
        name: 'Maya Okafor',
        email: 'maya@examples.rough.app',
      },
      account: { id: 'quillfeather', name: 'Quillfeather' },
    },
    hr: {
      user: {
        // The same person the HR API acts as.
        id: HR_VISITOR_ID,
        name: 'Noa Fairbairn',
        email: 'noa@examples.rough.app',
      },
      account: { id: 'brambleway', name: 'Brambleway' },
    },
  }

const isAppSlug = (value: string): value is AppSlug => value in IDENTITIES

const tokenUrl = (slug: AppSlug): string => `/api/rough-token/${slug}`

// Null until the app's Rough settings are complete.
const publicRoughConfig = (
  vars: object,
  slug: AppSlug,
): PublicRoughConfig | null => {
  const config = getRoughConfig(vars, slug)
  if (config === undefined) {
    return null
  }
  return {
    projectId: config.projectId,
    gatewayOrigin: config.gatewayOrigin,
    externalUserId: IDENTITIES[slug].user.id,
    externalAccountId: IDENTITIES[slug].account.id,
    tokenUrl: tokenUrl(slug),
  }
}

const NO_STORE = { 'Cache-Control': 'no-store' }

// POST /api/rough-token/<app>. Anyone may ask: every visitor is the example
// user. A real app checks its session first and signs for that user.
const roughTokenResponse = async (
  vars: object,
  slug: string,
): Promise<Response> => {
  if (!isAppSlug(slug)) {
    return Response.json(
      { error: 'No such app' },
      { status: 404, headers: NO_STORE },
    )
  }
  const config = getRoughConfig(vars, slug)
  if (config === undefined) {
    return Response.json(
      { error: 'Rough is not set up for this app' },
      { status: 503, headers: NO_STORE },
    )
  }
  const { user, account } = IDENTITIES[slug]
  const token = await mintRoughToken(config, user, account)
  return Response.json({ token }, { headers: NO_STORE })
}

export type { AppSlug }

export { publicRoughConfig, roughTokenResponse }

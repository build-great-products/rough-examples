import { importPKCS8, SignJWT } from 'jose'

// The Rough identity token: a 5-minute RS256 JWT, signed with our signing
// key, that says who the user is and which account they belong to. The SDK
// in the browser exchanges it with Rough for a session. See
// https://rough.app/docs/getting-started.

type RoughConfig = {
  projectId: string
  keyId: string
  privateKeyPem: string
  gatewayOrigin: string
}

type TokenUser = { id: string; name: string; email: string }
type TokenAccount = { id: string; name: string }

const TOKEN_LIFETIME_SECONDS = 5 * 60

const stringVar = (vars: object, name: string): string => {
  const value: unknown = Reflect.get(vars, name)
  return typeof value === 'string' ? value.trim() : ''
}

// From the Worker's vars and secret: ROUGH_PROJECT_ID_<SLUG>,
// ROUGH_SIGNING_KEY_ID, ROUGH_SIGNING_PRIVATE_KEY_PEM and
// ROUGH_GATEWAY_ORIGIN. Undefined until all three of the first are set.
const getRoughConfig = (
  vars: object,
  slug: string,
): RoughConfig | undefined => {
  const projectId = stringVar(vars, `ROUGH_PROJECT_ID_${slug.toUpperCase()}`)
  const keyId = stringVar(vars, 'ROUGH_SIGNING_KEY_ID')
  const privateKeyPem = stringVar(vars, 'ROUGH_SIGNING_PRIVATE_KEY_PEM')
  if (projectId === '' || keyId === '' || privateKeyPem === '') {
    return undefined
  }
  const gatewayOrigin =
    stringVar(vars, 'ROUGH_GATEWAY_ORIGIN') || 'https://gateway.rough.app'
  return { projectId, keyId, privateKeyPem, gatewayOrigin }
}

const keys = new Map<string, Promise<CryptoKey>>()

const importKey = (pem: string): Promise<CryptoKey> => {
  let key = keys.get(pem)
  if (key === undefined) {
    // A PEM pasted into one line keeps its line breaks as "\n".
    key = importPKCS8(pem.replaceAll('\\n', '\n'), 'RS256')
    key.catch(() => keys.delete(pem))
    keys.set(pem, key)
  }
  return key
}

const mintRoughToken = async (
  config: Pick<RoughConfig, 'projectId' | 'keyId' | 'privateKeyPem'>,
  user: TokenUser,
  account: TokenAccount,
  now: Date = new Date(),
): Promise<string> => {
  const privateKey = await importKey(config.privateKeyPem)
  const issuedAt = Math.floor(now.getTime() / 1000)
  return new SignJWT({
    rough: {
      user: { name: user.name, email: user.email },
      account: { id: account.id, name: account.name },
    },
  })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT', kid: config.keyId })
    .setIssuer(config.projectId)
    .setSubject(user.id)
    .setAudience('rough:session')
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + TOKEN_LIFETIME_SECONDS)
    .sign(privateKey)
}

export type { RoughConfig, TokenAccount, TokenUser }

export { getRoughConfig, mintRoughToken, TOKEN_LIFETIME_SECONDS }

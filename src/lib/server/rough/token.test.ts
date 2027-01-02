import {
  decodeProtectedHeader,
  exportPKCS8,
  generateKeyPair,
  jwtVerify,
} from 'jose'
import { describe, expect, test } from 'vitest'

import { publicRoughConfig, roughTokenResponse } from './identity.ts'

const setup = async () => {
  const { privateKey, publicKey } = await generateKeyPair('RS256', {
    extractable: true,
  })
  return {
    publicKey,
    vars: {
      ROUGH_PROJECT_ID_CRM: 'proj-1',
      ROUGH_SIGNING_KEY_ID: 'key-1',
      ROUGH_SIGNING_PRIVATE_KEY_PEM: await exportPKCS8(privateKey),
    },
  }
}

describe('the Rough token', () => {
  test('is signed for Maya in the shared account, for five minutes', async () => {
    const { publicKey, vars } = await setup()
    const response = await roughTokenResponse(vars, 'crm')
    expect(response.status).toBe(200)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    const { token } = (await response.json()) as { token: string }
    expect(decodeProtectedHeader(token)).toEqual({
      alg: 'RS256',
      typ: 'JWT',
      kid: 'key-1',
    })
    const { payload } = await jwtVerify(token, publicKey, {
      issuer: 'proj-1',
      audience: 'rough:session',
      subject: 'usr_maya',
    })
    expect(payload.rough).toEqual({
      user: { name: 'Maya Okafor', email: 'maya@examples.rough.app' },
      account: { id: 'quillfeather', name: 'Quillfeather' },
    })
    expect((payload.exp ?? 0) - (payload.iat ?? 0)).toBe(300)
  })

  test('the HR app signs for Noa, in its own account and project', async () => {
    const { publicKey, vars } = await setup()
    const response = await roughTokenResponse(
      { ...vars, ROUGH_PROJECT_ID_HR: 'proj-hr' },
      'hr',
    )
    const { token } = (await response.json()) as { token: string }
    const { payload } = await jwtVerify(token, publicKey, {
      issuer: 'proj-hr',
      audience: 'rough:session',
      subject: 'emp_noa',
    })
    expect(payload.rough).toMatchObject({
      account: { id: 'brambleway', name: 'Brambleway' },
    })
    expect((await roughTokenResponse(vars, 'hr')).status).toBe(503)
  })

  test('answers 503 until set up, and 404 for an unknown app', async () => {
    expect((await roughTokenResponse({}, 'crm')).status).toBe(503)
    const { vars } = await setup()
    expect((await roughTokenResponse(vars, 'nope')).status).toBe(404)
  })

  test('the page gets nothing secret', async () => {
    const { vars } = await setup()
    const config = publicRoughConfig(vars, 'crm')
    expect(config).toEqual({
      projectId: 'proj-1',
      gatewayOrigin: 'https://gateway.rough.app',
      externalUserId: 'usr_maya',
      externalAccountId: 'quillfeather',
      tokenUrl: '/api/rough-token/crm',
    })
    expect(JSON.stringify(config)).not.toContain('PRIVATE')
    expect(publicRoughConfig({}, 'crm')).toBeNull()
  })
})

// What the browser needs to start the Rough SDK: nothing secret.
type PublicRoughConfig = {
  projectId: string
  gatewayOrigin: string
  // The token's `sub` and `rough.account.id`; the SDK must use the same.
  externalUserId: string
  externalAccountId: string
  // Where the browser asks for an identity token.
  tokenUrl: string
}

export type { PublicRoughConfig }

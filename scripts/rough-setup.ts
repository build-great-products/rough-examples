#!/usr/bin/env node

// Sets up Rough for one example app (copied from the demo repo):
// - finds the app's Rough project by name, or creates it, and writes its
//   public ID into wrangler.jsonc as ROUGH_PROJECT_ID_<SLUG>;
// - when wrangler.jsonc has no ROUGH_SIGNING_KEY_ID yet, makes the signing
//   key every app shares: generates an RS256 key pair, sends Rough only the
//   public key, stores the private key as the Worker secret
//   ROUGH_SIGNING_PRIVATE_KEY_PEM (`wrangler secret put`) and writes the key
//   ID into wrangler.jsonc.
// The private key is never printed or written to disk. Commit wrangler.jsonc
// afterwards; the next deploy picks the vars up.
//
//   ROUGH_API_KEY=... node scripts/rough-setup.ts <slug> "<project name>" [--dry-run]
//
// ROUGH_API_KEY is a Rough REST API key with read:workspace and
// write:workspace, from the environment or ~/.config/demo-rough.env.
// ROUGH_API_ORIGIN defaults to https://in.rough.app. The Worker must exist
// (deploy once) before the secret can be set.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'

const ROOT = path.join(import.meta.dirname, '..')
const WRANGLER = path.join(ROOT, 'wrangler.jsonc')
const ENV_FILE = path.join(homedir(), '.config', 'demo-rough.env')

const die = (message: string): never => {
  console.error(`error: ${message}`)
  process.exit(1)
}

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const [slug, projectName] = args.filter((arg) => arg !== '--dry-run')
if (slug === undefined || projectName === undefined) {
  die('usage: node scripts/rough-setup.ts <slug> "<project name>" [--dry-run]')
}
if (!/^[a-z][a-z0-9-]*$/.test(slug ?? '')) {
  die(`'${slug}' is not an app slug`)
}

const fileEnv = (name: string): string | undefined => {
  if (!existsSync(ENV_FILE)) {
    return undefined
  }
  const line = readFileSync(ENV_FILE, 'utf8')
    .split('\n')
    .find((entry) => entry.startsWith(`${name}=`))
  return line?.slice(name.length + 1).replace(/^["']|["']$/g, '')
}

const apiKey = process.env.ROUGH_API_KEY ?? fileEnv('ROUGH_API_KEY') ?? ''
const apiOrigin =
  process.env.ROUGH_API_ORIGIN ??
  fileEnv('ROUGH_API_ORIGIN') ??
  'https://in.rough.app'
if (apiKey === '') {
  die(`ROUGH_API_KEY is not set (environment or ${ENV_FILE})`)
}

const api = async (
  method: 'GET' | 'POST',
  pathname: string,
  body?: unknown,
): Promise<unknown> => {
  const response = await fetch(new URL(pathname, apiOrigin), {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  if (!response.ok) {
    die(
      `${method} ${pathname} answered ${response.status}: ${text.slice(0, 300)}`,
    )
  }
  return JSON.parse(text)
}

// A string var in wrangler.jsonc, kept on its own line.
const readVar = (source: string, name: string): string | undefined =>
  new RegExp(`^ *"${name}": "([^"]*)"`, 'm').exec(source)?.[1]

const setVar = (source: string, name: string, value: string): string => {
  if (readVar(source, name) === undefined) {
    die(`wrangler.jsonc has no "${name}" var; add it (empty) first`)
  }
  return source.replace(
    new RegExp(`^( *"${name}": )"[^"]*"`, 'm'),
    (_, head: string) => `${head}"${value}"`,
  )
}

const projectVar = `ROUGH_PROJECT_ID_${slug?.toUpperCase().replaceAll('-', '_')}`
let wrangler = readFileSync(WRANGLER, 'utf8')

// The project: the first one with this name (the list is oldest first), or
// a new one.
type Project = { publicId: string; name: string }
const existing = (
  (await api(
    'GET',
    `/api/v1/project?name=${encodeURIComponent(projectName ?? '')}`,
  )) as Project[]
).find((project) => project.name === projectName)
let projectId = existing?.publicId
if (projectId !== undefined) {
  console.info(`found project "${projectName}" (${projectId})`)
} else if (dryRun) {
  console.info(`[dry-run] would create project "${projectName}"`)
} else {
  projectId = (
    (await api('POST', '/api/v1/project', { name: projectName })) as Project
  ).publicId
  console.info(`created project "${projectName}" (${projectId})`)
}
if (projectId !== undefined) {
  wrangler = setVar(wrangler, projectVar, projectId)
}

// The shared signing key, once.
const keyId = readVar(wrangler, 'ROUGH_SIGNING_KEY_ID') ?? ''
if (keyId !== '') {
  console.info(`signing key ${keyId} already set up; kept`)
} else if (dryRun) {
  console.info(
    '[dry-run] would create the shared signing key and set its secret',
  )
} else {
  const pair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify'],
  )
  const pem = async (
    label: string,
    format: 'spki' | 'pkcs8',
    key: CryptoKey,
  ) => {
    const der = Buffer.from(
      await crypto.subtle.exportKey(format, key),
    ).toString('base64')
    const lines = der.match(/.{1,64}/g) ?? []
    return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----\n`
  }
  const publicKey = await pem('PUBLIC KEY', 'spki', pair.publicKey)
  const privateKey = await pem('PRIVATE KEY', 'pkcs8', pair.privateKey)
  const created = (await api('POST', '/api/v1/signing-key', {
    name: 'examples.rough.app',
    publicKey,
  })) as { publicId?: string }
  const newKeyId = created.publicId?.trim() ?? ''
  if (newKeyId === '') {
    die('Rough created a signing key with no public ID; nothing saved')
  }
  execFileSync(
    'pnpm',
    ['exec', 'wrangler', 'secret', 'put', 'ROUGH_SIGNING_PRIVATE_KEY_PEM'],
    { cwd: ROOT, input: privateKey, stdio: ['pipe', 'inherit', 'inherit'] },
  )
  wrangler = setVar(wrangler, 'ROUGH_SIGNING_KEY_ID', newKeyId)
  console.info(`created signing key ${newKeyId} and set its private key secret`)
}

if (!dryRun) {
  writeFileSync(WRANGLER, wrangler)
  console.info('wrote wrangler.jsonc; commit it and deploy')
}

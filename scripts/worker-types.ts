#!/usr/bin/env node

// Writes worker-configuration.d.ts (the global Env) with `wrangler types`.
// Once a build exists, wrangler types Cloudflare.GlobalProps through the
// built Worker (.svelte-kit/cloudflare/_worker.js), which drags the build
// output into type checking and makes the file differ before and after a
// build. This drops that reference.

import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const ROOT = path.join(import.meta.dirname, '..')
const file = path.join(ROOT, 'worker-configuration.d.ts')

execFileSync('pnpm', ['exec', 'wrangler', 'types', '--strict-vars=false'], {
  cwd: ROOT,
  stdio: 'ignore',
})
const source = await readFile(file, 'utf8')
await writeFile(
  file,
  source.replace(
    /\tinterface GlobalProps \{\n\t\tmainModule: typeof import\("\.\/\.svelte-kit\/[^"]+"\);\n\t\}\n/g,
    '',
  ),
)

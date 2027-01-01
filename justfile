set dotenv-load := false

port := env("DEV_PORT", "5173")

# List available commands
help:
    @just --list

# Install dependencies
install:
    pnpm install --frozen-lockfile

# Build, then serve the Worker with wrangler on http://localhost:5173
dev: build
    pnpm exec wrangler dev --port {{ port }}

# Vite dev server with hot reload
dev-vite:
    pnpm exec vite dev --port {{ port }} --strictPort --clearScreen=false

# Production build into .svelte-kit/cloudflare
build:
    pnpm run build

# Unit tests
test *args:
    pnpm exec svelte-kit sync
    pnpm exec vitest run {{ args }}

# TypeScript + Svelte checking
typecheck:
    node scripts/worker-types.ts
    pnpm exec svelte-kit sync
    pnpm exec svelte-check --fail-on-warnings --tsconfig ./tsconfig.json

# Lint and format check
lint:
    pnpm exec biome check .

# Fix lint and formatting
fix:
    pnpm exec biome check --write .

# Everything that must pass before a push: lint, typecheck, test, build
check: lint typecheck test build

# Build and deploy the Worker
deploy: build
    #!/usr/bin/env bash
    set -euo pipefail
    source ./scripts/lib/cloudflare-env.sh
    pnpm run deploy:remote

# Create (or find) an app's Rough project and, once, the signing key; writes
# wrangler.jsonc and sets the private key secret. Needs ROUGH_API_KEY.
rough-setup slug name *args:
    #!/usr/bin/env bash
    set -euo pipefail
    source ./scripts/lib/cloudflare-env.sh
    node scripts/rough-setup.ts "{{ slug }}" "{{ name }}" {{ args }}

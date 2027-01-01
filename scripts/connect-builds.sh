#!/usr/bin/env bash
# Connects this repo to Cloudflare Workers Builds, so every push to main
# builds and deploys the rough-examples Worker on Cloudflare. The build is
# `pnpm run build` and the deploy `pnpm run deploy:remote` (wrangler deploy).
# Safe to re-run: it updates the existing trigger for the branch. Adapted from
# the demo repo's scripts/connect-builds.sh.
#
#   scripts/connect-builds.sh [--repo owner/name] [--branch main] [--build-token <name>]
#
# --build-token names the build token builds deploy with. Without it, the
# script uses the account's only build token, and stops (listing them) when
# there are several or none.
#
# Needs, once per account:
# - CLOUDFLARE_BUILDS_API_TOKEN: a user API token (the Builds API refuses
#   account tokens) with Workers Builds Configuration: Edit and Workers
#   Scripts: Read, in the environment or ~/.config/cloudflare.env.
# - The Cloudflare Workers and Pages GitHub app installed on the GitHub org.
# - A build token (Worker > Settings > Builds > API token) that can deploy
#   Workers.
# The Worker must exist: deploy once with `just deploy` first. Its secret
# (ROUGH_SIGNING_PRIVATE_KEY_PEM) stays on the Worker; the build needs none.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CF_API="https://api.cloudflare.com/client/v4"

say() { printf '%s\n' "$*"; }
warn() { printf '%s\n' "$*" >&2; }
die() {
  warn "error: $*"
  exit 1
}

for tool in curl jq; do
  command -v "$tool" >/dev/null || die "$tool is required"
done

REPO=""
BRANCH="main"
BUILD_TOKEN_NAME=""
while [ $# -gt 0 ]; do
  case "$1" in
  --repo) REPO="${2:-}"; shift ;;
  --branch) BRANCH="${2:-}"; shift ;;
  --build-token) BUILD_TOKEN_NAME="${2:-}"; shift ;;
  *) die "usage: scripts/connect-builds.sh [--repo owner/name] [--branch main] [--build-token <name>]" ;;
  esac
  shift
done

# shellcheck source=scripts/lib/cloudflare-env.sh
. "$ROOT/scripts/lib/cloudflare-env.sh"
NAME="$(sed -n 's/^  "name": "\([^"]*\)",$/\1/p' "$ROOT/wrangler.jsonc" | head -1)"
[ -n "$NAME" ] || die "could not read the Worker name from wrangler.jsonc"
if [ -z "$REPO" ]; then
  REPO="$(git -C "$ROOT" remote get-url origin | sed -E 's#^(git@github.com:|https://github.com/)##; s#\.git$##')"
fi
[[ "$REPO" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]] || die "could not tell the GitHub repo; pass --repo owner/name"

[ -n "${CLOUDFLARE_BUILDS_API_TOKEN:-}" ] ||
  die "CLOUDFLARE_BUILDS_API_TOKEN is not set (a user API token with Workers Builds Configuration: Edit and Workers Scripts: Read)"

# cf METHOD PATH [JSON]: calls the Cloudflare API under the account (PATH
# starts after /accounts/<id>, or with /user) and prints the response. Fails,
# printing Cloudflare's errors, when success is false. The token goes in a
# header and is never printed.
cf() {
  local method="$1" path="$2" body="${3:-}" url response
  case "$path" in
  /user*) url="$CF_API$path" ;;
  *) url="$CF_API/accounts/$CLOUDFLARE_ACCOUNT_ID$path" ;;
  esac
  local args=(-sS -X "$method" -H "Authorization: Bearer ${CF_TOKEN_OVERRIDE:-$CLOUDFLARE_API_TOKEN}")
  if [ -n "$body" ]; then
    args+=(-H 'Content-Type: application/json' --data "$body")
  fi
  response="$(curl "${args[@]}" "$url")" || die "$method $path: request failed"
  if [ "$(jq -r '.success // false' <<<"$response" 2>/dev/null)" != true ]; then
    warn "$method $path failed: $(jq -c '.errors // .' <<<"$response" 2>/dev/null || printf '%s' "${response:0:300}")"
    return 1
  fi
  printf '%s' "$response"
}
builds() { CF_TOKEN_OVERRIDE="$CLOUDFLARE_BUILDS_API_TOKEN" cf "$@"; }

TOKENS="$(builds GET /builds/tokens)" ||
  die "CLOUDFLARE_BUILDS_API_TOKEN was refused; it must be a user API token, not an account token"
TOKEN_NAMES="$(jq -r '.result[]?.build_token_name' <<<"$TOKENS")"
if [ -z "$BUILD_TOKEN_NAME" ] && [ "$(jq '.result | length' <<<"$TOKENS")" = 1 ]; then
  BUILD_TOKEN_NAME="$TOKEN_NAMES"
fi
BUILD_TOKEN_JSON="$(jq -c --arg n "$BUILD_TOKEN_NAME" '[.result[]? | select(.build_token_name == $n)][0] // empty' <<<"$TOKENS")"
if [ -z "$BUILD_TOKEN_NAME" ] || [ -z "$BUILD_TOKEN_JSON" ]; then
  warn "Pick a build token with --build-token <name>. Build tokens on the account:"
  while IFS= read -r token_name; do warn "  $token_name"; done <<<"${TOKEN_NAMES:-(none)}"
  exit 5
fi
BUILD_TOKEN="$(jq -r .build_token_uuid <<<"$BUILD_TOKEN_JSON")"
say "using build token \"$BUILD_TOKEN_NAME\""

REPO_JSON="$(gh api "repos/$REPO")" || die "cannot read $REPO with gh"

TAG="$(cf GET /workers/scripts | jq -r --arg n "$NAME" '.result[] | select(.id == $n) | .tag')"
[ -n "$TAG" ] || die "Worker $NAME does not exist yet; run just deploy once first"

CONNECTION="$(builds PUT /builds/repos/connections "$(jq -c '{
  provider_type: "github",
  provider_account_id: (.owner.id | tostring),
  provider_account_name: .owner.login,
  repo_id: (.id | tostring),
  repo_name: .name
}' <<<"$REPO_JSON")")" ||
  die "could not connect $REPO; the Cloudflare Workers and Pages GitHub app must be installed on its org"
CONNECTION_ID="$(jq -r '.result.repo_connection_uuid' <<<"$CONNECTION")"

TRIGGER_BODY="$(jq -nc --arg tag "$TAG" --arg conn "$CONNECTION_ID" --arg token "$BUILD_TOKEN" --arg branch "$BRANCH" '{
  external_script_id: $tag,
  repo_connection_uuid: $conn,
  build_token_uuid: $token,
  trigger_name: "Deploy \($branch)",
  build_command: "pnpm run build",
  deploy_command: "pnpm run deploy:remote",
  root_directory: "/",
  branch_includes: [$branch],
  branch_excludes: [],
  path_includes: ["*"],
  path_excludes: [],
  build_caching_enabled: true
}')"
EXISTING="$(builds GET "/builds/workers/$TAG/triggers" | jq -r --arg b "$BRANCH" '[.result[]? | select(.branch_includes == [$b])][0].trigger_uuid // empty')"
if [ -n "$EXISTING" ]; then
  builds PATCH "/builds/triggers/$EXISTING" "$TRIGGER_BODY" >/dev/null
  TRIGGER="$EXISTING"
  say "updated the Workers Builds trigger for $BRANCH"
else
  TRIGGER="$(builds POST /builds/triggers "$TRIGGER_BODY" | jq -r '.result.trigger_uuid')"
  say "created the Workers Builds trigger for $BRANCH"
fi

# The build image picks Node and pnpm from these; match package.json. See the
# demo repo's connect-builds.sh for why Node is pinned rather than left to the
# image (corepack there cannot start pnpm 12).
PNPM_VERSION="$(jq -r '.packageManager | sub("^pnpm@"; "")' "$ROOT/package.json")"
builds PATCH "/builds/triggers/$TRIGGER/environment_variables" "$(jq -nc --arg pnpm "$PNPM_VERSION" '{
  NODE_VERSION: {value: "26", is_secret: false},
  PNPM_VERSION: {value: $pnpm, is_secret: false}
}')" >/dev/null
say "done: pushes to $BRANCH on $REPO now deploy $NAME"

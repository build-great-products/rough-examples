# Sourced by the justfile and the scripts in scripts/. Loads
# CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID from ~/.config/cloudflare.env
# unless they are already set. Never prints them.

if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] || [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then
  if [ -f "${CLOUDFLARE_ENV_FILE:-$HOME/.config/cloudflare.env}" ]; then
    set -a
    # shellcheck disable=SC1090
    . "${CLOUDFLARE_ENV_FILE:-$HOME/.config/cloudflare.env}"
    set +a
  fi
fi
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] || [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then
  echo "CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID must be set, or be in ~/.config/cloudflare.env" >&2
  exit 1
fi
export CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID

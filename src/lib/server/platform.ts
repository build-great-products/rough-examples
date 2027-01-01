import { env } from 'cloudflare:workers'

// SvelteKit 3's Cloudflare adapter no longer passes `platform`: vars and
// secrets come from `cloudflare:workers`. Only this module imports it, so the
// rest takes plain arguments and tests in Node.
const getEnv = (): Env => env

export { getEnv }

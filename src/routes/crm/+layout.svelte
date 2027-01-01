<script lang="ts">
import '@fontsource-variable/ibm-plex-sans'

import { untrack } from 'svelte'

import type { LayoutProps } from './$types'

import { invalidateAll } from '$app/navigation'
import { page } from '$app/state'

import { createCrmClient } from '#lib/crm/client.ts'
import { setCrm } from '#lib/crm/context.ts'
import { initials } from '#lib/crm/format.ts'
import { SURFACE_KEYS } from '#lib/crm/surface-info.ts'
import { RoughSession } from '#lib/rough/session.svelte.ts'

let { data, children }: LayoutProps = $props()

// One API client and one Rough session for every CRM page, kept while the
// visitor moves between them.
const client = createCrmClient()
const rough = untrack(
  () =>
    new RoughSession(data.rough, SURFACE_KEYS, async () => {
      const { createCrmSurfaces } = await import('#lib/crm/surfaces.ts')
      return createCrmSurfaces(client)
    }),
)
setCrm({ client, rough })

// Reload the page's data after any change, from this page, a Feature, or
// another visitor.
$effect(() => client.onChange(() => void invalidateAll()))

const NAV = [
  { href: '/crm', label: 'Dashboard' },
  { href: '/crm/deals', label: 'Deals' },
  { href: '/crm/accounts', label: 'Accounts' },
  { href: '/crm/reports', label: 'Reports' },
]

const active = (href: string): boolean =>
  href === '/crm'
    ? page.url.pathname === '/crm'
    : page.url.pathname.startsWith(href)

const ROLE_LABELS = {
  rep: 'Sales rep',
  manager: 'Sales manager',
  viewer: 'Viewer',
}

// Outlines around the places Rough Features show. On by default; the
// visitor's choice is kept in localStorage.
const OUTLINES_KEY = 'rough-examples:surface-outlines'
let outlines = $state(true)

$effect(() => {
  try {
    outlines = localStorage.getItem(OUTLINES_KEY) !== 'off'
  } catch {
    // Storage can be blocked; keep the default.
  }
})

const toggleOutlines = () => {
  outlines = !outlines
  try {
    localStorage.setItem(OUTLINES_KEY, outlines ? 'on' : 'off')
  } catch {
    // Storage can be blocked; the choice lasts until the page reloads.
  }
}
</script>

<div class="crm" data-outlines={outlines ? 'on' : 'off'} {@attach rough.attach}>
  <div class="example-bar">
    <span class="where">
      <a class="back" href="/">Rough examples</a>
      <span class="sep" aria-hidden="true">/</span>
      <span>CRM</span>
    </span>
    <button type="button" class="outline-toggle" aria-pressed={outlines} onclick={toggleOutlines}>
      <span class="switch" aria-hidden="true"></span>
      Outline<span class="long"> Rough Surfaces</span>
    </button>
    <a class="source" href="https://github.com/build-great-products/rough-examples/tree/main/src/lib/crm">Source</a>
  </div>
  <div class="frame">
    <aside class="side">
      <a class="brand" href="/crm">
        <svg class="mark" viewBox="0 0 24 24" aria-hidden="true">
          <path class="vane" d="M19.5 3.5c-6.2.6-10.4 4.9-11.3 11.6l3.6-.4c4.6-1.2 7.4-5.6 7.7-11.2Z" />
          <path class="shaft" d="M19.5 3.5 4.5 20.5" />
        </svg>
        Quillfeather
      </a>
      <nav aria-label="CRM">
        {#each NAV as item (item.href)}
          <a class="nav" class:on={active(item.href)} href={item.href} aria-current={active(item.href) ? 'page' : undefined}>
            {item.label}
          </a>
        {/each}
      </nav>
      <div class="me">
        <span class="avatar" aria-hidden="true">{initials(data.user.name)}</span>
        <span class="who">
          <strong>{data.user.name}</strong>
          <small>{ROLE_LABELS[data.user.role]}</small>
        </span>
      </div>
    </aside>
    <main class="main">
      {@render children()}
      <p class="made-up">All companies and people here are made up.</p>
    </main>
  </div>
</div>

<style>
/*
 * Quillfeather's tokens. Six colours do the work: a bottle-green rail for
 * the app's own chrome, a cool pale ground, white surfaces, ink, hairlines
 * and one green for actions and selection. Amber and red are kept for
 * state (a stuck deal, an error) and never used as decoration. Plum is not
 * Quillfeather's: it marks where Rough Features show. One family,
 * IBM Plex Sans, self-hosted, on a fixed rem scale; figures are tabular so
 * money lines up.
 */
.crm {
  --rail: #1f3b35;
  --rail-ink: #e4ede9;
  --rail-muted: #a9bdb6;
  --paper: #f1f3f0;
  --surface: #fff;
  --ink: #18211e;
  --muted: #58635f;
  --line: #d3dad6;
  --accent: #1d5e4e;
  --accent-soft: #e1ece7;
  --warn: #8a5300;
  --bad: #a3261c;
  --ok: #1d6b3c;
  --rough: #6a3f8f;
  --rough-soft: #f6f1f9;

  --text-meta: 0.8125rem;
  --text-ui: 0.875rem;
  --text-body: 0.9375rem;
  --text-section: 1.0625rem;
  --text-figure: 1.375rem;
  --text-title: 1.75rem;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;

  --radius: 6px;

  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: "IBM Plex Sans Variable", system-ui, sans-serif;
  font-size: var(--text-body);
  font-variant-numeric: tabular-nums;
  line-height: 1.45;
}

.crm :global(::selection) {
  background: #c5ddd3;
  color: var(--ink);
}

.crm :global(:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.crm :global(a) {
  text-underline-offset: 0.2em;
}

.crm :global(h1),
.crm :global(h2),
.crm :global(h3) {
  font-weight: 600;
  letter-spacing: -0.01em;
}

.example-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-4);
  padding: 4px var(--space-4);
  border-bottom: 1px solid var(--line);
  background: var(--surface);
  color: var(--muted);
  font-size: var(--text-meta);
}

.where {
  display: flex;
  gap: var(--space-2);
}

.example-bar a {
  color: var(--ink);
  text-decoration: none;
}

.example-bar a:hover {
  text-decoration: underline;
}

.outline-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-left: auto;
  padding: 2px var(--space-1);
  border: 0;
  border-radius: 4px;
  background: none;
  color: var(--ink);
  font: inherit;
  cursor: pointer;
}

.outline-toggle:hover {
  color: var(--rough);
}

.switch {
  position: relative;
  width: 26px;
  height: 14px;
  border-radius: 7px;
  background: var(--muted);
  transition: background-color 160ms ease-out;
}

.switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #fff;
  transition: transform 160ms ease-out;
}

.outline-toggle[aria-pressed="true"] .switch {
  background: var(--rough);
}

.outline-toggle[aria-pressed="true"] .switch::after {
  transform: translateX(12px);
}

.example-bar .source {
  color: var(--muted);
  text-decoration: underline;
}

@media (max-width: 479px) {
  .example-bar {
    column-gap: var(--space-3);
  }

  .long {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

@media (prefers-reduced-motion: reduce) {
  .switch,
  .switch::after {
    transition: none;
  }
}

.frame {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.side {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-3) var(--space-4) var(--space-2);
  background: var(--rail);
  color: var(--rail-ink);
}

.side :global(:focus-visible) {
  outline-color: var(--rail-ink);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: #fff;
  font-size: 1.0625rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  text-decoration: none;
}

.mark {
  width: 22px;
  height: 22px;
}

.vane {
  fill: #9fc9b8;
}

.shaft {
  fill: none;
  stroke: #fff;
  stroke-width: 1.6;
  stroke-linecap: round;
}

nav {
  display: flex;
  order: 3;
  width: 100%;
  flex-wrap: wrap;
  gap: 2px;
  margin: 0 calc(var(--space-2) * -1);
}

.nav {
  padding: var(--space-2);
  border-radius: var(--radius);
  color: var(--rail-muted);
  font-size: var(--text-ui);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}

.nav:hover {
  color: #fff;
}

.nav.on {
  background: rgb(255 255 255 / 0.1);
  color: #fff;
  font-weight: 600;
}

.me {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-left: auto;
}

.avatar {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #9fc9b8;
  color: var(--rail);
  font-size: 0.75rem;
  font-weight: 600;
}

.who {
  display: grid;
  line-height: 1.25;
  font-size: var(--text-meta);
}

.who strong {
  font-weight: 600;
}

.who small {
  color: var(--rail-muted);
  font-size: inherit;
}

.main {
  min-width: 0;
  padding: var(--space-5) var(--space-4) var(--space-7);
}

.made-up {
  margin: var(--space-6) 0 0;
  color: var(--muted);
  font-size: var(--text-meta);
}

@media (min-width: 900px) {
  .frame {
    grid-template-columns: 208px minmax(0, 1fr);
    min-height: calc(100vh - 31px);
  }

  .side {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
    gap: var(--space-5);
    padding: var(--space-5) var(--space-3);
  }

  .brand {
    padding: 0 var(--space-2);
  }

  nav {
    flex-direction: column;
    order: 0;
    margin: 0;
  }

  .nav {
    padding: 7px var(--space-2);
    font-size: var(--text-body);
  }

  .me {
    margin: auto 0 0;
    padding: var(--space-3) var(--space-2) 0;
    border-top: 1px solid rgb(255 255 255 / 0.12);
  }

  .main {
    max-width: 1240px;
    padding: var(--space-6) var(--space-6) var(--space-7);
  }
}
</style>

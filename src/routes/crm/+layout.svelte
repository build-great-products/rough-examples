<script lang="ts">
import '@fontsource-variable/ibm-plex-sans'

import Buildings from 'phosphor-svelte/lib/Buildings'
import ChartBar from 'phosphor-svelte/lib/ChartBar'
import Feather from 'phosphor-svelte/lib/Feather'
import Handshake from 'phosphor-svelte/lib/Handshake'
import SquaresFour from 'phosphor-svelte/lib/SquaresFour'
import type { Component } from 'svelte'
import { untrack } from 'svelte'

import type { LayoutProps } from './$types'

import { goto, invalidateAll } from '$app/navigation'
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
      return createCrmSurfaces(client, (path) => goto(path))
    }),
)
setCrm({ client, rough })

// Reload the page's data after any change, from this page, a Feature, or
// another visitor.
$effect(() => client.onChange(() => void invalidateAll()))

const NAV: { href: string; label: string; icon: Component }[] = [
  { href: '/crm', label: 'Dashboard', icon: SquaresFour },
  { href: '/crm/deals', label: 'Deals', icon: Handshake },
  { href: '/crm/accounts', label: 'Accounts', icon: Buildings },
  { href: '/crm/reports', label: 'Reports', icon: ChartBar },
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
      <span>Outline{' '}<span class="long">Rough Surfaces</span></span>
    </button>
    <a class="source" href="https://github.com/build-great-products/rough-examples/tree/main/src/lib/crm">Source</a>
  </div>
  <header class="top">
    <div class="top-inner">
      <a class="brand" href="/crm">
        <span class="mark"><Feather size="20" weight="fill" aria-hidden="true" /></span>
        Quillfeather
      </a>
      <nav aria-label="CRM">
        {#each NAV as item (item.href)}
          <a class="nav" class:on={active(item.href)} href={item.href} aria-current={active(item.href) ? 'page' : undefined}>
            <item.icon size="18" weight={active(item.href) ? 'fill' : 'regular'} aria-hidden="true" />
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
    </div>
  </header>
  <main class="main">
    {@render children()}
    <p class="made-up">All companies and people here are made up.</p>
  </main>
</div>

<style>
/*
 * Quillfeather's tokens. Five colours carry the app: a warm near-white
 * ground, warm ink, warm hairlines, a forest green for the brand and for
 * actions, and a highlighter yellow for "look here" (where you are, a deal
 * that's stuck). Red and a deeper green are for errors and wins only.
 * Plum is not Quillfeather's: it marks where Rough Features show.
 * One family, IBM Plex Sans, self-hosted, on a fixed rem scale; figures
 * are tabular so money lines up. Icons are Phosphor, regular weight, with
 * fill for the current page.
 */
.crm {
  --paper: #fbfaf7;
  --surface: #fff;
  --ink: #221e19;
  --muted: #675f55;
  --line: #e6e0d6;
  --accent: #1f5a45;
  --accent-soft: #e3eee7;
  --marker: #f7d54e;
  --marker-soft: #fcefb4;
  --bad: #a3261c;
  --ok: #1d6b3c;
  --warn: #7a5200;
  --rough: #6a3f8f;
  --rough-soft: #f7f2fa;

  --text-meta: 0.8125rem;
  --text-ui: 0.875rem;
  --text-body: 1rem;
  --text-section: 1.125rem;
  --text-figure: 1.5rem;
  --text-title: 2.125rem;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;

  --radius: 8px;
  --radius-panel: 12px;

  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: "IBM Plex Sans Variable", system-ui, sans-serif;
  font-size: var(--text-body);
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}

.crm :global(::selection) {
  background: var(--marker-soft);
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
  font-weight: 700;
  letter-spacing: -0.015em;
}

.example-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-4);
  padding: 4px var(--space-4);
  background: var(--ink);
  color: #d9d2c7;
  font-size: var(--text-meta);
}

.example-bar :global(:focus-visible) {
  outline-color: var(--marker);
}

.where {
  display: flex;
  gap: var(--space-2);
}

.example-bar a {
  color: #fff;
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
  color: #fff;
  font: inherit;
  cursor: pointer;
}

.switch {
  position: relative;
  width: 26px;
  height: 14px;
  border-radius: 7px;
  background: #8c8479;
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
  background: #b08ad0;
}

.outline-toggle[aria-pressed="true"] .switch::after {
  transform: translateX(12px);
}

.example-bar .source {
  color: #d9d2c7;
  text-decoration: underline;
}

.top {
  border-bottom: 1px solid var(--line);
  background: var(--surface);
}

.top-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-5);
  max-width: 1160px;
  margin: 0 auto;
  padding: var(--space-3) var(--space-4);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--ink);
  font-size: 1.1875rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  text-decoration: none;
}

.mark {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--accent);
  color: var(--marker);
}

nav {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  order: 3;
  width: 100%;
  gap: var(--space-2);
}

.nav {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 6px 0;
  border-radius: var(--radius);
  color: var(--muted);
  font-size: var(--text-meta);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}

.nav:hover {
  color: var(--ink);
  background: var(--paper);
}

.nav.on {
  background: var(--marker-soft);
  color: var(--ink);
  font-weight: 700;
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
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 0.75rem;
  font-weight: 700;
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
  color: var(--muted);
  font-size: inherit;
}

.main {
  min-width: 0;
  max-width: 1160px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-4) var(--space-7);
}

.made-up {
  margin: var(--space-7) 0 0;
  color: var(--muted);
  font-size: var(--text-meta);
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

@media (min-width: 900px) {
  .top-inner {
    flex-wrap: nowrap;
    padding: var(--space-3) var(--space-6);
  }

  nav {
    display: flex;
    order: 0;
    width: auto;
    margin: 0 0 0 var(--space-4);
  }

  .nav {
    flex-direction: row;
    gap: 6px;
    padding: 7px var(--space-3);
    font-size: var(--text-body);
  }

  .main {
    padding: var(--space-7) var(--space-6) var(--space-7);
  }
}

@media (prefers-reduced-motion: reduce) {
  .switch,
  .switch::after {
    transition: none;
  }
}
</style>

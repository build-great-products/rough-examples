<script lang="ts">
import '@fontsource-variable/figtree'

import AirplaneTilt from 'phosphor-svelte/lib/AirplaneTilt'
import Clock from 'phosphor-svelte/lib/Clock'
import House from 'phosphor-svelte/lib/House'
import Plant from 'phosphor-svelte/lib/Plant'
import Stamp from 'phosphor-svelte/lib/Stamp'
import UsersThree from 'phosphor-svelte/lib/UsersThree'
import type { Component } from 'svelte'
import { untrack } from 'svelte'

import type { LayoutProps } from './$types'

import { goto, invalidateAll } from '$app/navigation'
import { page } from '$app/state'

import { createHrClient } from '#lib/hr/client.ts'
import { setHr } from '#lib/hr/context.ts'
import { initials } from '#lib/hr/format.ts'
import { SURFACE_KEYS } from '#lib/hr/surface-info.ts'
import ExampleBar from '#lib/patterns/ExampleBar.svelte'
import { Outlines } from '#lib/patterns/outlines.svelte.ts'
import { RoughSession } from '#lib/rough/session.svelte.ts'

let { data, children }: LayoutProps = $props()

// One API client and one Rough session for every HR page, kept while the
// visitor moves between them.
const client = createHrClient()
const rough = untrack(
  () =>
    new RoughSession(data.rough, SURFACE_KEYS, async () => {
      const { createHrSurfaces } = await import('#lib/hr/surfaces.ts')
      return createHrSurfaces(client, (path) => goto(path))
    }),
)
setHr({ client, rough })

// Reload the page's data after any change, from this page, a Feature, or
// another visitor.
$effect(() => client.onChange(() => void invalidateAll()))

const NAV: { href: string; label: string; icon: Component }[] = [
  { href: '/hr', label: 'Home', icon: House },
  { href: '/hr/leave', label: 'Leave', icon: AirplaneTilt },
  { href: '/hr/timesheet', label: 'Timesheet', icon: Clock },
  { href: '/hr/approvals', label: 'Approvals', icon: Stamp },
  { href: '/hr/people', label: 'People', icon: UsersThree },
]

const active = (href: string): boolean =>
  href === '/hr'
    ? page.url.pathname === '/hr'
    : page.url.pathname.startsWith(href)

const outlines = new Outlines()
$effect(outlines.load)
</script>

<div class="hr" data-outlines={outlines.on ? 'on' : 'off'} {@attach rough.attach}>
  <ExampleBar
    app="HR"
    source="https://github.com/build-great-products/rough-examples/tree/main/src/lib/hr"
    {outlines}
  />
  <div class="frame">
    <header class="side">
      <a class="brand" href="/hr">
        <span class="mark"><Plant size="18" weight="fill" aria-hidden="true" /></span>
        Brambleway
      </a>
      <nav aria-label="HR">
        {#each NAV as item (item.href)}
          <a class="nav" class:on={active(item.href)} href={item.href} aria-current={active(item.href) ? 'page' : undefined}>
            <item.icon size="20" weight={active(item.href) ? 'fill' : 'regular'} aria-hidden="true" />
            <span class="label">{item.label}</span>
            {#if item.href === '/hr/approvals' && data.waiting > 0}
              <span class="count" aria-label="{data.waiting} waiting">{data.waiting}</span>
            {/if}
          </a>
        {/each}
      </nav>
      <a class="me" href="/hr/people/{data.user.id}">
        <span class="avatar" aria-hidden="true">{initials(data.user.name)}</span>
        <span class="who">
          <strong>{data.user.name}</strong>
          <small>{data.user.jobTitle}</small>
        </span>
      </a>
    </header>
    <main class="main">
      {@render children()}
      <p class="made-up">All companies and people here are made up.</p>
    </main>
  </div>
</div>

<style>
/*
 * Brambleway's tokens. A cool linen ground, navy ink and a navy sidebar,
 * with terracotta for actions and links. Leave types each have a colour
 * (annual blue, personal ochre, unpaid slate) used as small tags, and
 * status uses green and red sparingly. Plum is not Brambleway's: it marks
 * where Rough Features show. One family, Figtree, self-hosted, with
 * tabular figures so hours and days line up. Icons are Phosphor, regular
 * weight, with fill for the current page.
 */
.hr {
  --paper: #f5f4f0;
  --surface: #fff;
  --ink: #1b2233;
  --muted: #5d6474;
  --line: #e1e0d9;
  --navy: #1e2a44;
  --navy-ink: #c9d0de;
  --accent: #b8431c;
  --accent-soft: #fbe8df;
  --marker: #f2b880;
  --annual: #2a62a8;
  --annual-soft: #e3edf9;
  --personal: #8a5a00;
  --personal-soft: #f8edd3;
  --unpaid: #4e5667;
  --unpaid-soft: #eceef2;
  --bad: #b42318;
  --bad-soft: #fde8e6;
  --ok: #23703f;
  --ok-soft: #e2f2e7;
  --rough: #6a3f8f;
  --rough-soft: #f7f2fa;

  --text-meta: 0.8125rem;
  --text-ui: 0.875rem;
  --text-body: 1rem;
  --text-section: 1.125rem;
  --text-figure: 1.75rem;
  --text-title: 2rem;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;

  --radius: 6px;
  --radius-panel: 10px;

  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: "Figtree Variable", system-ui, sans-serif;
  font-size: var(--text-body);
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}

.hr :global(::selection) {
  background: var(--accent-soft);
  color: var(--ink);
}

.hr :global(:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.hr :global(a) {
  text-underline-offset: 0.2em;
}

.hr :global(h1),
.hr :global(h2),
.hr :global(h3) {
  font-weight: 700;
  letter-spacing: -0.02em;
}

.side {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4) var(--space-2);
  background: var(--navy);
  color: var(--navy-ink);
}

.side :global(:focus-visible) {
  outline-color: var(--marker);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: #fff;
  font-size: 1.1875rem;
  font-weight: 750;
  letter-spacing: -0.02em;
  text-decoration: none;
}

.mark {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--accent);
  color: #fff;
}

nav {
  display: grid;
  grid-column: 1 / -1;
  grid-row: 2;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--space-1);
}

.nav {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 6px 0;
  border-radius: var(--radius);
  color: var(--navy-ink);
  font-size: 0.75rem;
  font-weight: 550;
  text-decoration: none;
  white-space: nowrap;
}

.nav:hover {
  background: rgb(255 255 255 / 6%);
  color: #fff;
}

.nav.on {
  background: rgb(255 255 255 / 11%);
  color: #fff;
  font-weight: 700;
}

.count {
  position: absolute;
  top: 2px;
  left: calc(50% + 8px);
  min-width: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--marker);
  color: var(--navy);
  font-size: 0.6875rem;
  font-weight: 750;
  line-height: 18px;
  text-align: center;
}

.me {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: inherit;
  text-decoration: none;
}

.avatar {
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--marker);
  color: var(--navy);
  font-size: 0.75rem;
  font-weight: 750;
}

.who {
  display: none;
  line-height: 1.25;
  font-size: var(--text-meta);
}

.who strong {
  color: #fff;
  font-weight: 650;
}

.who small {
  font-size: inherit;
}

.main {
  min-width: 0;
  max-width: 1120px;
  padding: var(--space-5) var(--space-4) var(--space-7);
}

.made-up {
  margin: var(--space-7) 0 0;
  color: var(--muted);
  font-size: var(--text-meta);
}

@media (min-width: 960px) {
  .frame {
    display: grid;
    grid-template-columns: 232px minmax(0, 1fr);
    /* The sidebar's colour runs the full height, below the sticky part. */
    background: linear-gradient(to right, var(--navy) 232px, transparent 232px);
  }

  .side {
    position: sticky;
    top: 0;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-6);
    height: calc(100vh - 28px);
    padding: var(--space-5) var(--space-4);
  }

  .brand {
    padding: 0 var(--space-2);
  }

  nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .nav {
    flex-direction: row;
    gap: var(--space-3);
    padding: 9px var(--space-3);
    font-size: var(--text-body);
  }

  .count {
    position: static;
    margin-left: auto;
  }

  .me {
    margin-top: auto;
    padding: var(--space-2);
    border-radius: var(--radius);
  }

  .me:hover {
    background: rgb(255 255 255 / 6%);
  }

  .who {
    display: grid;
  }

  .main {
    width: 100%;
    padding: var(--space-6) var(--space-6) var(--space-7);
  }
}
</style>

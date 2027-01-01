<script lang="ts">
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
</script>

<div class="crm" {@attach rough.attach}>
  <div class="example-bar">
    <a class="back" href="/">Rough examples</a>
    <span class="sep">/</span>
    <span>CRM</span>
    <a class="source" href="https://github.com/build-great-products/rough-examples/tree/main/src/lib/crm">Source</a>
  </div>
  <div class="frame">
    <aside class="side">
      <a class="brand" href="/crm">
        <span class="logo" aria-hidden="true">Q</span>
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
.crm {
  --accent: #3b4cca;
  --accent-soft: #eceefc;
  --ink: #1b1d24;
  --muted: #646877;
  --line: #e1e3ea;
  --paper: #f6f7f9;
  --bad: #b3261e;
  --ok: #1f7a3a;
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
}

.example-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: #111318;
  color: #c9ccd6;
  font-size: 0.85rem;
}

.example-bar a {
  color: #fff;
  text-decoration: none;
}

.sep {
  opacity: 0.5;
}

.example-bar .source {
  margin-left: auto;
  color: #c9ccd6;
  text-decoration: underline;
}

.frame {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.side {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--line);
  background: #fff;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--ink);
  font-weight: 700;
  text-decoration: none;
}

.logo {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--accent);
  color: #fff;
  font-size: 0.9rem;
}

nav {
  display: flex;
  gap: 4px;
  order: 3;
  width: 100%;
  overflow-x: auto;
}

.nav {
  padding: 8px 9px;
  border-radius: 8px;
  color: var(--muted);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}

.nav.on {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 600;
}

.me {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.avatar {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #f0d9c4;
  color: #5b3a1e;
  font-size: 0.8rem;
  font-weight: 700;
}

.who {
  display: grid;
  line-height: 1.2;
  font-size: 0.85rem;
}

.who small {
  color: var(--muted);
}

.main {
  min-width: 0;
  padding: 20px 16px 96px;
}

.made-up {
  margin: 32px 0 0;
  color: var(--muted);
  font-size: 0.8rem;
}

@media (min-width: 900px) {
  .frame {
    grid-template-columns: 220px minmax(0, 1fr);
    min-height: calc(100vh - 37px);
  }

  .side {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
    gap: 20px;
    padding: 20px 12px;
    border-right: 1px solid var(--line);
    border-bottom: 0;
  }

  nav {
    flex-direction: column;
    order: 0;
  }

  .nav {
    padding: 8px 12px;
  }

  .me {
    margin: auto 0 0;
  }

  .main {
    padding: 28px 32px 96px;
  }
}
</style>

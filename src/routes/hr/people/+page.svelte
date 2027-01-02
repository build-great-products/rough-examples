<script lang="ts">
import UsersThree from 'phosphor-svelte/lib/UsersThree'

import type { SiteId } from '#lib/hr/schema.ts'
import type { PageProps } from './$types'

import { EMPLOYMENT_LABELS, initials } from '#lib/hr/format.ts'
import PageHead from '#lib/patterns/PageHead.svelte'

// The directory is the app's own page, with no Surface on it. Each person's
// profile has a panel Surface.

let { data }: PageProps = $props()

const SITES: { id: SiteId | 'all'; label: string }[] = [
  { id: 'all', label: 'Everyone' },
  { id: 'harbour', label: 'Harbour Street' },
  { id: 'millbrook', label: 'Millbrook' },
  { id: 'quarry', label: 'Quarry Lane' },
]

let site = $state<SiteId | 'all'>('all')
const shown = $derived(
  site === 'all'
    ? data.people
    : data.people.filter((person) => person.siteId === site),
)
</script>

<svelte:head>
  <title>People · Brambleway</title>
</svelte:head>

<PageHead title="People" icon={UsersThree} />

<div class="filters" role="group" aria-label="Site">
  {#each SITES as option (option.id)}
    <button type="button" aria-pressed={site === option.id} onclick={() => (site = option.id)}>
      {option.label}
    </button>
  {/each}
</div>

<ul class="people" role="list">
  {#each shown as person (person.id)}
    <li>
      <a class="person" href="/hr/people/{person.id}">
        <span class="avatar" aria-hidden="true">{initials(person.name)}</span>
        <span class="name">
          <strong>{person.name}</strong>
          <small>{person.jobTitle}</small>
        </span>
        <span class="site">{person.siteName}</span>
        <span class="type">{EMPLOYMENT_LABELS[person.employmentType]}</span>
        <span class="away">{#if person.awayToday}<span class="tag">Away today</span>{/if}</span>
      </a>
    </li>
  {/each}
</ul>

<style>
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: var(--space-4);
}

.filters button {
  min-height: 34px;
  padding: 4px 14px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink);
  font: inherit;
  font-size: var(--text-ui);
  cursor: pointer;
}

.filters button:hover {
  border-color: var(--muted);
}

.filters button[aria-pressed="true"] {
  border-color: var(--navy);
  background: var(--navy);
  color: #fff;
  font-weight: 650;
}

.people {
  margin: 0;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius-panel);
  background: var(--surface);
  overflow: hidden;
}

li + li {
  border-top: 1px solid var(--line);
}

.person {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) auto;
  gap: 2px var(--space-3);
  align-items: center;
  padding: var(--space-3) var(--space-4);
  color: inherit;
  text-decoration: none;
}

.person:hover {
  background: var(--paper);
}

.person:hover strong {
  text-decoration: underline;
}

.avatar {
  display: grid;
  grid-row: span 2;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--annual-soft);
  color: var(--navy);
  font-size: 0.75rem;
  font-weight: 750;
}

.name {
  display: grid;
  min-width: 0;
  line-height: 1.3;
}

.name small,
.site,
.type {
  color: var(--muted);
  font-size: var(--text-ui);
}

.site,
.type {
  display: none;
}

.away {
  grid-row: span 2;
  grid-column: 3;
  grid-row-start: 1;
}

.tag {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: var(--text-meta);
  font-weight: 650;
  white-space: nowrap;
}

@media (min-width: 720px) {
  .person {
    grid-template-columns: 36px minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) 100px;
  }

  .avatar,
  .away {
    grid-row: auto;
    grid-column: auto;
  }

  .site,
  .type {
    display: block;
  }
}
</style>

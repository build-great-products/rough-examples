<script lang="ts">
import ImageIcon from 'phosphor-svelte/lib/Image'
import PencilSimple from 'phosphor-svelte/lib/PencilSimple'
import type { Attachment } from 'svelte/attachments'

import { page } from '$app/state'

import { getCrm } from '#lib/crm/context.ts'
import { REPORTS } from '#lib/crm/surface-info.ts'
import FeatureFrame from '#lib/patterns/FeatureFrame.svelte'
import SurfaceFrame from '#lib/patterns/SurfaceFrame.svelte'

// One report, full width. The id comes from the URL, so it is checked
// against the Surface's published Features before it is mounted.

const { rough } = getCrm()

// Every published report, for the switcher. The current one is in the list
// too, marked with aria-current, so the strip keeps its order.
const reports = $derived(rough.features[REPORTS.key])

const feature = $derived(
  reports.find((entry) => entry.id === page.params.featureId),
)

// Keeps the current report in view when the strip scrolls sideways.
const showCurrent: Attachment<HTMLElement> = (element) => {
  element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
</script>

<svelte:head>
  <title>{feature?.name || 'Report'} · Quillfeather CRM</title>
</svelte:head>

<a class="crumb" href="/crm/reports">Reports</a>

{#if feature && reports.length > 1}
  <nav class="switcher" aria-label="Reports">
    <ul role="list">
      {#each reports as entry (entry.id)}
        <li>
          <a
            href="/crm/reports/{entry.id}"
            aria-current={entry.id === feature.id ? 'page' : undefined}
            {@attach entry.id === feature.id ? showCurrent : undefined}
          >
            {#if entry.screenshot}
              <img src={entry.screenshot.thumbUrl} alt="" width="64" height="48" loading="lazy">
            {:else}
              <span class="thumb" aria-hidden="true"><ImageIcon size="18" weight="duotone" /></span>
            {/if}
            <span class="label">{entry.name || 'Untitled Feature'}</span>
          </a>
        </li>
      {/each}
    </ul>
  </nav>
{/if}

{#if feature && rough.ready}
  <header>
    <h1>{feature.name || 'Untitled Feature'}</h1>
    <button
      type="button"
      disabled={rough.opening}
      onclick={() => rough.openBuilder(REPORTS.key, feature.id)}
    >
      <PencilSimple size="16" aria-hidden="true" /> Edit in the Builder
    </button>
  </header>
  <SurfaceFrame surfaceKey={REPORTS.key}>
    {#key feature.id}
      <FeatureFrame name={feature.name}>
        <div class="feature" data-rough-status={rough.status} {@attach rough.mount(REPORTS.key, feature.id)}></div>
      </FeatureFrame>
    {/key}
  </SurfaceFrame>
{:else if rough.status === 'unconfigured'}
  <p class="muted">Rough is not set up here yet.</p>
{:else if !rough.settled}
  <p class="muted">Loading the report...</p>
{:else}
  <p class="muted">This report isn't published, or it was removed.</p>
{/if}

<style>
.crumb {
  display: inline-block;
  margin-bottom: var(--space-1);
  color: var(--muted);
  font-size: var(--text-ui);
  text-decoration: underline;
  text-decoration-color: var(--line);
}

.crumb:hover {
  color: var(--ink);
  text-decoration-color: currentColor;
}

.switcher {
  margin: var(--space-2) 0 var(--space-4);
}

.switcher ul {
  display: flex;
  gap: var(--space-2);
  margin: 0;
  padding: 2px 2px var(--space-2);
  overflow-x: auto;
  scroll-snap-type: x proximity;
  scrollbar-width: thin;
}

.switcher li {
  flex: none;
  scroll-snap-align: start;
}

.switcher a {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  max-width: 240px;
  min-height: 44px;
  padding: 4px var(--space-3) 4px 4px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--ink);
  font-size: var(--text-ui);
  text-decoration: none;
  transition:
    border-color 160ms ease-out,
    background-color 160ms ease-out;
}

.switcher a:hover {
  border-color: var(--muted);
}

.switcher a:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.switcher a[aria-current='page'] {
  border-color: var(--accent);
  background: var(--accent-soft);
  font-weight: 600;
}

.switcher img,
.thumb {
  flex: none;
  width: 48px;
  height: 36px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: var(--paper);
  object-fit: cover;
}

.thumb {
  display: grid;
  place-items: center;
  color: var(--muted);
}

.label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

h1 {
  margin: 0;
  font-size: var(--text-title);
  line-height: 1.15;
  overflow-wrap: anywhere;
}

button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--ink);
  font: inherit;
  font-size: var(--text-ui);
  cursor: pointer;
}

button:hover:not(:disabled) {
  border-color: var(--muted);
}

button:disabled {
  opacity: 0.6;
  cursor: default;
}

.feature {
  min-width: 0;
  min-height: 400px;
  border: 1px solid var(--line);
  border-radius: var(--radius-panel);
  background: var(--surface);
  overflow: hidden;
}

.muted {
  color: var(--muted);
}
</style>

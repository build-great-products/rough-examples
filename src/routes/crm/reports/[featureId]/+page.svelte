<script lang="ts">
import PencilSimple from 'phosphor-svelte/lib/PencilSimple'

import { page } from '$app/state'

import { getCrm } from '#lib/crm/context.ts'
import { REPORTS } from '#lib/crm/surface-info.ts'
import SurfaceFrame from '#lib/crm/ui/SurfaceFrame.svelte'

// One report, full width. The id comes from the URL, so it is checked
// against the Surface's published Features before it is mounted.

const { rough } = getCrm()

const feature = $derived(
  rough.features[REPORTS.key].find(
    (entry) => entry.id === page.params.featureId,
  ),
)
</script>

<svelte:head>
  <title>{feature?.name || 'Report'} · Quillfeather CRM</title>
</svelte:head>

<a class="crumb" href="/crm/reports">Reports</a>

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
      <div class="feature" data-rough-status={rough.status} {@attach rough.mount(REPORTS.key, feature.id)}></div>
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

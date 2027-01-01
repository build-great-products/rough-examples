<script lang="ts">
import { page } from '$app/state'

import { getCrm } from '#lib/crm/context.ts'
import { REPORTS } from '#lib/crm/surface-info.ts'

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
      Edit in the Builder
    </button>
  </header>
  {#key feature.id}
    <div class="feature" data-rough-status={rough.status} {@attach rough.mount(REPORTS.key, feature.id)}></div>
  {/key}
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
  margin-bottom: 6px;
  color: var(--muted);
  font-size: 0.85rem;
  text-decoration: none;
}

header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

h1 {
  margin: 0;
  font-size: 1.5rem;
  overflow-wrap: anywhere;
}

button {
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #fff;
  font: inherit;
  cursor: pointer;
}

.feature {
  min-width: 0;
  min-height: 400px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #fff;
  overflow: hidden;
}

.muted {
  color: var(--muted);
}
</style>

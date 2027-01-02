<script lang="ts" generics="Key extends string">
import type { RoughSession } from '#lib/rough/session.svelte.ts'

import BuildButton from './BuildButton.svelte'
import EmptyState from './EmptyState.svelte'
import FeatureFrame from './FeatureFrame.svelte'

// A place on a page for one Surface's Features: a record panel, a
// dashboard widget or a page's main body. Mounts every published Feature
// with mountRoughFeature(); each keeps the SDK's edit control, which
// reopens that Feature in the Builder. With none yet, shows the empty
// state. Without a title there is no header: a page whose body is the
// Surface puts its build button in the page head instead.

let {
  session,
  surfaceKey,
  title,
  promptList,
  layout = 'stack',
}: {
  session: RoughSession<Key>
  surfaceKey: Key
  title?: string
  promptList: readonly { label: string; prompt: string }[]
  layout?: 'stack' | 'grid'
} = $props()

const features = $derived(session.features[surfaceKey] ?? [])
</script>

<section class="slot" aria-label={title} data-rough-status={session.status}>
  {#if title}
    <header>
      <h2>{title}</h2>
      {#if features.length > 0}
        <BuildButton {session} {surfaceKey} label="Add" quiet />
      {/if}
    </header>
  {/if}
  {#if features.length === 0}
    <EmptyState {session} {surfaceKey} {promptList} compact={layout === 'stack' && title !== undefined} />
  {:else if session.ready}
    <div class="features" class:grid={layout === 'grid'}>
      {#each features as feature (feature.id)}
        <FeatureFrame name={feature.name}>
          <div class="feature" {@attach session.mount(surfaceKey, feature.id)}></div>
        </FeatureFrame>
      {/each}
    </div>
  {/if}
</section>

<style>
.slot {
  display: grid;
  gap: 12px;
  align-content: start;
  min-width: 0;
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

h2 {
  margin: 0;
  font-size: var(--text-section, 1rem);
}

.features {
  display: grid;
  gap: 20px;
  min-width: 0;
}

.grid {
  /* Masonry: widgets flow down columns at their own height, no row gaps. */
  display: block;
  columns: 280px;
  column-gap: 20px;
}

.grid > :global(*) {
  break-inside: avoid;
  margin-bottom: 20px;
}

.feature {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--line, #d9d6cf);
  border-radius: var(--radius-panel, 10px);
  background: var(--surface, #fff);
}
</style>

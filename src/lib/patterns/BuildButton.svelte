<script lang="ts" generics="Key extends string">
import Plus from 'phosphor-svelte/lib/Plus'

import type { RoughSession } from '#lib/rough/session.svelte.ts'

// Our own button to open the Builder: creates a draft on the Surface (or
// reuses the last one) and opens the full-screen Builder on it.

let {
  session,
  surfaceKey,
  label = 'Build a Feature',
  quiet = false,
}: {
  session: RoughSession<Key>
  surfaceKey: Key
  label?: string
  quiet?: boolean
} = $props()
</script>

{#if session.status !== 'unconfigured'}
  <button
    type="button"
    class="build"
    class:quiet
    disabled={!session.ready || session.opening}
    onclick={() => session.openBuilder(surfaceKey)}
  >
    <Plus size="16" weight="bold" aria-hidden="true" />
    {session.opening ? 'Opening...' : label}
  </button>
{/if}

<style>
.build {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 38px;
  padding: 6px 16px;
  border: 1px solid var(--accent, #3b4cca);
  border-radius: var(--radius, 8px);
  background: var(--accent, #3b4cca);
  color: #fff;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.build:hover:not(:disabled) {
  filter: brightness(0.88);
}

.build.quiet {
  background: transparent;
  color: var(--accent, #3b4cca);
}

.build.quiet:hover:not(:disabled) {
  filter: none;
  background: var(--accent-soft, #eceefc);
}

.build:disabled {
  opacity: 0.6;
  cursor: default;
}
</style>

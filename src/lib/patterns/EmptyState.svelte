<script lang="ts" generics="Key extends string">
import Lightbulb from 'phosphor-svelte/lib/Lightbulb'

import type { RoughSession } from '#lib/rough/session.svelte.ts'

import BuildButton from './BuildButton.svelte'

// What a Surface shows before it has Features: ideas from its promptList
// (the same ones the Builder offers) and a button to start. The first
// Feature list can be empty while Rough loads, so until the session has
// settled this says it is still looking rather than "nothing here".

let {
  session,
  surfaceKey,
  promptList,
  compact = false,
}: {
  session: RoughSession<Key>
  surfaceKey: Key
  promptList: readonly { label: string; prompt: string }[]
  compact?: boolean
} = $props()
</script>

<div class="empty" class:compact>
  {#if session.status === 'unconfigured'}
    <p class="muted">Rough is not set up here yet.</p>
  {:else if session.status === 'error'}
    <p class="bad" role="status">{session.problem}</p>
  {:else if !session.settled}
    <p class="muted">Looking for Features...</p>
  {:else}
    <p class="lead"><Lightbulb size="18" weight="duotone" aria-hidden="true" /> No Features here yet. You could build:</p>
    <ul>
      {#each promptList as idea (idea.label)}
        <li>
          <strong>{idea.label}.</strong>
          {idea.prompt}
        </li>
      {/each}
    </ul>
    <BuildButton {session} {surfaceKey} />
  {/if}
</div>

<style>
.empty {
  display: grid;
  gap: 12px;
  justify-items: start;
  padding: 20px 24px;
  border: 1px solid var(--line, #d9d6cf);
  border-radius: var(--radius-panel, 10px);
  background: var(--surface, #fff);
  font-size: 0.9375rem;
}

.compact {
  padding: 16px;
  font-size: 0.875rem;
}

li {
  max-width: 70ch;
}

li strong {
  color: var(--ink, #1d1d1b);
  font-weight: 600;
}

p {
  margin: 0;
}

.lead {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
}

.lead :global(svg) {
  flex: none;
  color: var(--accent, currentColor);
}

ul {
  display: grid;
  gap: 6px;
  margin: 0;
  padding-left: 18px;
  color: var(--muted, #6b6860);
}

.muted {
  color: var(--muted, #6b6860);
}

.bad {
  color: var(--bad, #b3261e);
}
</style>

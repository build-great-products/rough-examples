<script lang="ts">
import type { Component, Snippet } from 'svelte'

// A page's title with its icon, an optional line under it (a record's
// details), and the page's main action on the right.

let {
  title,
  sub,
  icon: Icon,
  actions,
}: {
  title: string
  sub?: string
  icon?: Component
  actions?: Snippet
} = $props()
</script>

<header class="head">
  <div class="titles">
    <h1>
      {#if Icon}<span class="icon"><Icon size="0.9em" weight="duotone" aria-hidden="true" /></span>{/if}
      {title}
    </h1>
    {#if sub}<p class="sub">{sub}</p>{/if}
  </div>
  {#if actions}<div class="actions">{@render actions()}</div>{/if}
</header>

<style>
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}

.titles {
  min-width: 0;
}

h1 {
  display: flex;
  align-items: center;
  gap: 0.35em;
  margin: 0;
  font-size: var(--text-title);
  line-height: 1.1;
  overflow-wrap: anywhere;
}

.icon {
  display: inline-flex;
  flex: none;
  color: var(--accent);
}

.sub {
  max-width: 60ch;
  margin: var(--space-2) 0 0;
  color: var(--muted);
  font-size: var(--text-section);
  line-height: 1.45;
  text-wrap: pretty;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>

<script lang="ts">
import type { Snippet } from 'svelte'

// A page's title, an optional line under it, actions on the right, and a
// small note about the Rough pattern the page shows.

let {
  title,
  sub,
  note,
  actions,
}: { title: string; sub?: string; note?: string; actions?: Snippet } = $props()
</script>

<header class="head">
  <div class="titles">
    <h1>{title}</h1>
    {#if sub}<p class="sub">{sub}</p>{/if}
  </div>
  {#if actions}<div class="actions">{@render actions()}</div>{/if}
</header>
{#if note}
  <aside class="note" aria-label="About this page">
    <strong>About this page.</strong>
    {note}
  </aside>
{/if}

<style>
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.titles {
  min-width: 0;
}

h1 {
  margin: 0;
  font-size: var(--text-title);
  line-height: 1.15;
  overflow-wrap: anywhere;
}

.sub {
  margin: var(--space-1) 0 0;
  color: var(--muted);
}

.actions {
  display: flex;
  gap: var(--space-2);
}

/* The note speaks about the example, not as Quillfeather, so it sits
   outside the app's surfaces: no fill, a full hairline, a capped measure. */
.note {
  max-width: 60ch;
  margin: 0 0 var(--space-5);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  color: var(--muted);
  font-size: var(--text-ui);
  line-height: 1.5;
  text-wrap: pretty;
}

.note strong {
  color: var(--ink);
  font-weight: 600;
}
</style>

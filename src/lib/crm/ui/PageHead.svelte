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
  gap: 12px;
  margin-bottom: 14px;
}

.titles {
  min-width: 0;
}

h1 {
  margin: 0;
  font-size: 1.5rem;
  overflow-wrap: anywhere;
}

.sub {
  margin: 6px 0 0;
  color: var(--muted);
}

.actions {
  display: flex;
  gap: 8px;
}

.note {
  margin: 0 0 20px;
  padding: 10px 14px;
  border-left: 3px solid var(--accent);
  border-radius: 0 8px 8px 0;
  background: var(--accent-soft);
  font-size: 0.88rem;
  line-height: 1.5;
}
</style>

<script lang="ts">
import type { Snippet } from 'svelte'

// A page's title, an optional line under it, and actions on the right.

let {
  title,
  sub,
  actions,
}: { title: string; sub?: string; actions?: Snippet } = $props()
</script>

<header class="head">
  <div class="titles">
    <h1>{title}</h1>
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
  gap: var(--space-3);
  margin-bottom: var(--space-5);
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
</style>

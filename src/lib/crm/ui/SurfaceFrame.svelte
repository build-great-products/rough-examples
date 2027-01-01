<script lang="ts">
import type { Snippet } from 'svelte'

// Marks a part of the page where Rough Features show: an outline in the
// Rough colour with a label naming the Surface. The toggle in the top bar
// turns every outline off by setting data-outlines="off" on the CRM root.

let { surfaceKey, children }: { surfaceKey: string; children: Snippet } =
  $props()
</script>

<div class="surface-frame">
  <p class="label">Rough Surface <code>{surfaceKey}</code></p>
  {@render children()}
</div>

<style>
.surface-frame {
  position: relative;
  min-width: 0;
  padding: var(--space-5) var(--space-4) var(--space-4);
  border: 1.5px solid var(--rough);
  border-radius: 10px;
  background: var(--rough-soft);
  transition:
    border-color 160ms ease-out,
    background-color 160ms ease-out,
    padding 160ms ease-out;
}

.label {
  position: absolute;
  top: 0;
  left: var(--space-3);
  max-width: calc(100% - var(--space-5));
  margin: 0;
  padding: 1px var(--space-2);
  overflow: hidden;
  border-radius: 4px;
  background: var(--rough);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.5;
  white-space: nowrap;
  text-overflow: ellipsis;
  transform: translateY(-50%);
}

code {
  margin-left: var(--space-1);
  font-family: ui-monospace, "SFMono-Regular", Menlo, monospace;
  font-size: 0.6875rem;
  font-weight: 400;
  opacity: 0.85;
}

:global([data-outlines="off"]) .surface-frame {
  padding: 0;
  border-color: transparent;
  background: transparent;
}

:global([data-outlines="off"]) .label {
  display: none;
}

@media (prefers-reduced-motion: reduce) {
  .surface-frame {
    transition: none;
  }
}
</style>

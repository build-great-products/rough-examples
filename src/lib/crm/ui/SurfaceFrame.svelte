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
  /* The outline is drawn outside the box with shadows, so turning it on or
     off never moves or resizes anything inside. */
  --ring: 10px;
  position: relative;
  min-width: 0;
  border-radius: 6px;
  background: var(--rough-soft);
  box-shadow:
    0 0 0 var(--ring) var(--rough-soft),
    0 0 0 calc(var(--ring) + 1.5px) var(--rough);
  transition:
    box-shadow 160ms ease-out,
    background-color 160ms ease-out;
}

.label {
  position: absolute;
  z-index: 1;
  top: calc(-1 * var(--ring) - 0.75px);
  left: 0;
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
  transition:
    opacity 160ms ease-out,
    visibility 160ms;
}

code {
  margin-left: var(--space-1);
  font-family: ui-monospace, "SFMono-Regular", Menlo, monospace;
  font-size: 0.6875rem;
  font-weight: 400;
  opacity: 0.85;
}

:global([data-outlines="off"]) .surface-frame {
  /* Same ring size, transparent colours: the outline fades, it does not shrink. */
  background: transparent;
  box-shadow:
    0 0 0 var(--ring) transparent,
    0 0 0 calc(var(--ring) + 1.5px) transparent;
}

:global([data-outlines="off"]) .label {
  opacity: 0;
  visibility: hidden;
}

@media (prefers-reduced-motion: reduce) {
  .surface-frame,
  .label {
    transition: none;
  }
}
</style>

<script lang="ts">
import type { Snippet } from 'svelte'

// Marks a part of the page where Rough Features show: a dashed outline in
// the Rough colour with a label naming the Surface. The toggle in the example
// bar turns every outline off by setting data-outlines="off" on the app root.

let { surfaceKey, children }: { surfaceKey: string; children: Snippet } =
  $props()
</script>

<div class="surface-frame">
  <p class="label">Rough Surface <code>{surfaceKey}</code></p>
  {@render children()}
</div>

<style>
.surface-frame {
  /* A dashed outline drawn outside the box, so turning it on or off never
     moves anything inside. The Features in it get the solid outline. */
  --ring: 12px;
  position: relative;
  min-width: 0;
  border-radius: 6px;
  outline: 1px dashed color-mix(in srgb, var(--rough) 55%, transparent);
  outline-offset: var(--ring);
  transition: outline-color 160ms ease-out;
}

.label {
  position: absolute;
  z-index: 1;
  top: calc(-1 * var(--ring) - 0.5px);
  /* Right end of the line, clear of the tags on the Features inside. */
  right: 0;
  max-width: calc(100% - var(--space-5));
  margin: 0;
  padding: 0 6px;
  overflow: hidden;
  background: var(--paper);
  color: var(--rough);
  font-family: ui-monospace, "SFMono-Regular", Menlo, monospace;
  font-size: 0.6875rem;
  line-height: 1.6;
  white-space: nowrap;
  text-overflow: ellipsis;
  transform: translateY(-50%);
  transition:
    opacity 160ms ease-out,
    visibility 160ms;
}

code {
  margin-left: 4px;
  font-family: inherit;
  font-size: inherit;
  font-weight: 600;
}

:global([data-outlines="off"]) .surface-frame {
  outline-color: transparent;
}

:global([data-outlines="off"]) .label {
  opacity: 0;
  visibility: hidden;
}

/* On a phone the Surface label would sit on top of the Feature tags, and
   the Feature tags matter more. */
@media (max-width: 640px) {
  .label {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .surface-frame,
  .label {
    transition: none;
  }
}
</style>

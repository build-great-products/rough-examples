<script lang="ts">
import type { Snippet } from 'svelte'

// Marks one mounted Rough Feature, like a browser's element inspector: an
// outline drawn outside the box and a tag with the Feature's name. It shows
// which parts of the page the user built and can change. The outline never
// takes space, so turning it off (data-outlines="off" on an ancestor) moves
// nothing.

let { name, children }: { name: string; children: Snippet } = $props()
</script>

<div class="feature-frame">
  <span class="tag" aria-hidden="true">Rough Feature <b>{name || 'Untitled'}</b></span>
  {@render children()}
</div>

<style>
.feature-frame {
  position: relative;
  min-width: 0;
  border-radius: var(--radius-panel, 10px);
  outline: 1.5px solid var(--rough, #6a3f8f);
  outline-offset: 3px;
  transition: outline-color 160ms ease-out;
}

.tag {
  position: absolute;
  z-index: 1;
  /* Offset with transform only: a negative top breaks column balancing in
     Chrome when the Feature sits in a masonry layout. */
  top: 0;
  left: 10px;
  max-width: calc(100% - 20px);
  padding: 0 6px;
  overflow: hidden;
  border-radius: 3px;
  background: var(--rough, #6a3f8f);
  color: #fff;
  font-family: ui-monospace, "SFMono-Regular", Menlo, monospace;
  font-size: 0.6875rem;
  line-height: 1.6;
  white-space: nowrap;
  text-overflow: ellipsis;
  transform: translateY(calc(-50% - 4.5px));
  pointer-events: none;
  transition:
    opacity 160ms ease-out,
    visibility 160ms;
}

b {
  margin-left: 4px;
  font-weight: 600;
}

:global([data-outlines="off"]) .feature-frame {
  outline-color: transparent;
}

:global([data-outlines="off"]) .tag {
  opacity: 0;
  visibility: hidden;
}

@media (prefers-reduced-motion: reduce) {
  .feature-frame,
  .tag {
    transition: none;
  }
}
</style>

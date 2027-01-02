<script lang="ts">
import type { Outlines } from './outlines.svelte.ts'

// The dark strip above each example app: where you are, the toggle for the
// outlines around Rough Surfaces and Features, and a link to the app's
// source. It belongs to the examples site, not to the made-up app under it.

let {
  app,
  source,
  outlines,
}: { app: string; source: string; outlines: Outlines } = $props()
</script>

<div class="example-bar">
  <span class="where">
    <a class="back" href="/">Rough examples</a>
    <span class="sep" aria-hidden="true">/</span>
    <span>{app}</span>
  </span>
  <button type="button" class="outline-toggle" aria-pressed={outlines.on} onclick={outlines.toggle}>
    <span class="switch" aria-hidden="true"></span>
    <span>Outline{' '}<span class="long">Rough Features</span></span>
  </button>
  <a class="source" href={source}>Source</a>
</div>

<style>
.example-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-4);
  padding: 4px var(--space-4);
  background: var(--ink);
  color: #d9d2c7;
  font-size: var(--text-meta);
}

.example-bar :global(:focus-visible) {
  outline-color: var(--marker, #f7d54e);
}

.where {
  display: flex;
  gap: var(--space-2);
}

.example-bar a {
  color: #fff;
  text-decoration: none;
}

.example-bar a:hover {
  text-decoration: underline;
}

.outline-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-left: auto;
  padding: 2px var(--space-1);
  border: 0;
  border-radius: 4px;
  background: none;
  color: #fff;
  font: inherit;
  cursor: pointer;
}

.switch {
  position: relative;
  width: 26px;
  height: 14px;
  border-radius: 7px;
  background: #8c8479;
  transition: background-color 160ms ease-out;
}

.switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #fff;
  transition: transform 160ms ease-out;
}

.outline-toggle[aria-pressed="true"] .switch {
  background: #b08ad0;
}

.outline-toggle[aria-pressed="true"] .switch::after {
  transform: translateX(12px);
}

.example-bar .source {
  color: #d9d2c7;
  text-decoration: underline;
}

@media (max-width: 479px) {
  .example-bar {
    column-gap: var(--space-3);
  }

  .long {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

@media (prefers-reduced-motion: reduce) {
  .switch,
  .switch::after {
    transition: none;
  }
}
</style>

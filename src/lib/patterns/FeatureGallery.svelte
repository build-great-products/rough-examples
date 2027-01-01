<script lang="ts" generics="Key extends string">
import type { RoughFeature } from '@roughapp/feature'
import ImageIcon from 'phosphor-svelte/lib/Image'
import PencilSimple from 'phosphor-svelte/lib/PencilSimple'

import type { RoughSession } from '#lib/rough/session.svelte.ts'

import EmptyState from './EmptyState.svelte'

// A gallery of one Surface's published Features, from
// subscribeToRoughFeatures(). Each card shows the Feature's screenshot
// (640x480 thumbnail, linking to the 1280x960 one) and its owner. The
// screenshot is undefined until Rough captures it after publishing, or if
// capture fails, so cards have a placeholder. Screenshots show the Feature
// with sample data, not the user's. owner.name can be undefined for a
// while; owner.externalUserId tells the user's own Features apart.

let {
  session,
  surfaceKey,
  promptList,
  href,
}: {
  session: RoughSession<Key>
  surfaceKey: Key
  promptList: readonly { label: string; prompt: string }[]
  href: (feature: RoughFeature) => string
} = $props()

let filter = $state<'all' | 'mine'>('all')

const all = $derived(session.features[surfaceKey] ?? [])
const shown = $derived(
  filter === 'mine' ? all.filter((feature) => session.isMine(feature)) : all,
)

const ownerLabel = (feature: RoughFeature): string => {
  if (session.isMine(feature)) {
    return 'Built by you'
  }
  return feature.owner.name === undefined
    ? 'Built by a teammate'
    : `Built by ${feature.owner.name}`
}
</script>

<section class="gallery" aria-label="Features" data-rough-status={session.status}>
  {#if all.length === 0}
    <EmptyState {session} {surfaceKey} {promptList} />
  {:else}
    <div class="filters" role="group" aria-label="Show">
      <button type="button" class:on={filter === 'all'} onclick={() => (filter = 'all')}>
        All <span>{all.length}</span>
      </button>
      <button type="button" class:on={filter === 'mine'} onclick={() => (filter = 'mine')}>
        Built by you <span>{all.filter((feature) => session.isMine(feature)).length}</span>
      </button>
    </div>
    <ul class="cards" role="list">
      {#each shown as feature (feature.id)}
        <li class="card">
          {#if feature.screenshot}
            <a class="shot" href={feature.screenshot.url} target="_blank" rel="noopener" title="Full-size screenshot">
              <img src={feature.screenshot.thumbUrl} alt="" width="640" height="480" loading="lazy">
            </a>
          {:else}
            <div class="shot placeholder" aria-hidden="true">
              <ImageIcon size="28" weight="duotone" />
              <span>Screenshot on its way</span>
            </div>
          {/if}
          <div class="meta">
            <a class="name" href={href(feature)}>{feature.name || 'Untitled Feature'}</a>
            <span class="owner" class:mine={session.isMine(feature)}>{ownerLabel(feature)}</span>
          </div>
          <div class="actions">
            <a class="open" href={href(feature)}>Open</a>
            <button
              type="button"
              class="edit"
              disabled={!session.ready || session.opening}
              onclick={() => session.openBuilder(surfaceKey, feature.id)}
            >
              <PencilSimple size="15" aria-hidden="true" />
              Edit
            </button>
          </div>
        </li>
      {:else}
        <li class="none">You haven't built any here yet.</li>
      {/each}
    </ul>
  {/if}
</section>

<style>
.gallery {
  display: grid;
  gap: 16px;
  min-width: 0;
}

.filters {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.filters button {
  min-height: 32px;
  padding: 4px 12px;
  border: 1px solid var(--line, #d9d6cf);
  border-radius: 999px;
  background: var(--surface, #fff);
  color: var(--ink, #1d1d1b);
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}

.filters button:hover {
  border-color: var(--muted, #6b6860);
}

.filters button.on {
  border-color: var(--accent, #1d1d1b);
  background: var(--accent-soft, #ecebe6);
  color: var(--accent, #1d1d1b);
  font-weight: 600;
}

.filters span {
  margin-left: 2px;
  font-weight: 400;
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
}

.card {
  display: grid;
  grid-template-rows: auto 1fr auto;
  overflow: hidden;
  border: 1px solid var(--line, #d9d6cf);
  border-radius: var(--radius-panel, 12px);
  background: var(--surface, #fff);
}

.shot {
  display: block;
  aspect-ratio: 4 / 3;
  border-bottom: 1px solid var(--line, #d9d6cf);
  background: var(--paper, #f3f2ee);
}

.shot img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.placeholder {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 6px;
  color: var(--muted, #6b6860);
  font-size: 0.875rem;
}

.meta {
  display: grid;
  gap: 2px;
  padding: 12px 14px 4px;
}

.name {
  color: var(--ink, #1d1d1b);
  font-weight: 600;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.owner {
  color: var(--muted, #6b6860);
  font-size: 0.85rem;
}

.owner.mine {
  color: var(--accent, #3b4cca);
  font-weight: 600;
}

.actions {
  display: flex;
  gap: 8px;
  padding: 8px 14px 14px;
}

.open,
.edit {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 5px 12px;
  border: 1px solid var(--line, #d9d6cf);
  border-radius: var(--radius, 8px);
  background: var(--surface, #fff);
  color: var(--ink, #1d1d1b);
  font: inherit;
  font-size: 0.875rem;
  text-decoration: none;
  cursor: pointer;
}

.open:hover,
.edit:hover:not(:disabled) {
  border-color: var(--muted, #6b6860);
}

.edit:disabled {
  opacity: 0.6;
  cursor: default;
}

.none {
  color: var(--muted, #6b6860);
}
</style>

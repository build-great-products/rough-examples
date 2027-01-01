<script lang="ts">
import type { PageProps } from './$types'

import { getCrm } from '#lib/crm/context.ts'
import { day, money } from '#lib/crm/format.ts'
import { isOpen, STAGE_LABELS } from '#lib/crm/schema.ts'
import { DASHBOARD_WIDGET } from '#lib/crm/surface-info.ts'
import PageHead from '#lib/crm/ui/PageHead.svelte'
import StageChip from '#lib/crm/ui/StageChip.svelte'
import SurfaceFrame from '#lib/crm/ui/SurfaceFrame.svelte'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'

let { data }: PageProps = $props()
const { rough } = getCrm()

const open = $derived(data.totals.filter((total) => isOpen(total.stage)))
const openValue = $derived(open.reduce((sum, total) => sum + total.value, 0))
const openCount = $derived(open.reduce((sum, total) => sum + total.count, 0))
const won = $derived(data.totals.find((total) => total.stage === 'won'))
const widest = $derived(Math.max(1, ...open.map((total) => total.value)))
</script>

<svelte:head>
  <title>Dashboard · Quillfeather CRM</title>
</svelte:head>

<PageHead title="Dashboard" />

<section class="widgets">
  <SurfaceFrame surfaceKey={DASHBOARD_WIDGET.key}>
    <FeatureSlot
      session={rough}
      surfaceKey={DASHBOARD_WIDGET.key}
      title="Widgets"
      promptList={DASHBOARD_WIDGET.promptList}
      layout="grid"
    />
  </SurfaceFrame>
</section>

<dl class="summary">
  <div>
    <dt>Open pipeline</dt>
    <dd class="figure">{money(openValue)}</dd>
    <dd>{openCount} deals</dd>
  </div>
  <div>
    <dt>Closing in 30 days</dt>
    <dd class="figure">{money(data.closingSoon.reduce((sum, deal) => sum + deal.amount, 0))}</dd>
    <dd>{data.closingSoon.length} deals</dd>
  </div>
  <div>
    <dt>Won</dt>
    <dd class="figure">{money(won?.value ?? 0)}</dd>
    <dd>{won?.count ?? 0} deals</dd>
  </div>
</dl>

<div class="columns">
  <section class="panel">
    <h2>Pipeline by stage</h2>
    <ul class="bars" role="list">
      {#each open as total (total.stage)}
        <li>
          <span class="label">{STAGE_LABELS[total.stage]}</span>
          <span class="bar"><span style:width="{(total.value / widest) * 100}%"></span></span>
          <span class="value">{money(total.value)} <small>({total.count})</small></span>
        </li>
      {/each}
    </ul>
  </section>

  <section class="panel">
    <h2>Closing in the next 30 days</h2>
    <ul class="deals" role="list">
      {#each data.closingSoon as deal (deal.id)}
        <li>
          <div class="deal-main">
            <a class="deal-name" href="/crm/accounts/{deal.accountId}">{deal.accountName}</a>
            <small>{deal.name} · {deal.ownerName}</small>
          </div>
          <div class="deal-side">
            <strong>{money(deal.amount)}</strong>
            <small>{day(deal.expectedCloseDate)}</small>
          </div>
          <span class="deal-stage"><StageChip stage={deal.stage} /></span>
        </li>
      {:else}
        <li class="muted">Nothing is due to close in the next 30 days.</li>
      {/each}
    </ul>
  </section>
</div>

<style>
.summary {
  display: grid;
  margin: 0 0 var(--space-5);
  border-block: 1px solid var(--line);
}

.summary > div {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--space-2);
  padding: 10px 0;
}

.summary > div + div {
  border-top: 1px solid var(--line);
}

.summary dt {
  flex-basis: 100%;
}

@media (min-width: 560px) {
  .summary {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .summary > div {
    display: grid;
    gap: 2px;
    align-content: start;
    padding: var(--space-3) var(--space-4) var(--space-3) 0;
  }

  .summary > div + div {
    padding-left: var(--space-4);
    border-top: 0;
    border-left: 1px solid var(--line);
  }
}

dt,
dd {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-ui);
}

dt {
  color: var(--ink);
  font-weight: 500;
}

.figure {
  color: var(--ink);
  font-size: var(--text-figure);
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.01em;
}

.widgets {
  margin-bottom: var(--space-6);
}

.columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(360px, 100%), 1fr));
  gap: var(--space-4);
  align-items: start;
}

.panel {
  padding: var(--space-4);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
}

h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-section);
}

ul {
  display: grid;
  margin: 0;
  padding: 0;
}

.bars {
  gap: var(--space-3);
}

.bars li {
  display: grid;
  grid-template-columns: 96px 1fr auto;
  align-items: center;
  gap: var(--space-3);
  font-size: var(--text-ui);
}

.bar {
  height: 8px;
  background: var(--paper);
}

.bar span {
  display: block;
  height: 100%;
  background: var(--accent);
}

.value {
  min-width: 8.5ch;
  font-weight: 500;
  text-align: right;
}

.value small {
  display: inline-block;
  min-width: 3ch;
  margin-left: var(--space-1);
  text-align: left;
}

.deals li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-1) var(--space-3);
  padding: var(--space-3) 0;
  border-top: 1px solid var(--line);
}

.deals li:first-child {
  padding-top: 0;
  border-top: 0;
}

.deals li:last-child {
  padding-bottom: 0;
}

.deal-main,
.deal-side {
  display: grid;
  min-width: 0;
}

.deal-side {
  text-align: right;
}

.deal-side strong {
  font-weight: 600;
}

.deal-stage {
  grid-column: 1 / -1;
}

.deal-name {
  color: var(--ink);
  font-weight: 600;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.deal-name:hover {
  text-decoration: underline;
}

small,
.muted {
  color: var(--muted);
  font-size: var(--text-meta);
}

@media (min-width: 520px) {
  .deals li {
    grid-template-columns: minmax(0, 1fr) auto 7.5rem;
  }

  .deal-stage {
    grid-column: auto;
  }
}
</style>

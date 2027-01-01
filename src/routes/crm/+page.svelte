<script lang="ts">
import type { PageProps } from './$types'

import { DASHBOARD_NOTE } from '#lib/copy.ts'

import { getCrm } from '#lib/crm/context.ts'
import { day, money } from '#lib/crm/format.ts'
import { isOpen, STAGE_LABELS } from '#lib/crm/schema.ts'
import { DASHBOARD_WIDGET } from '#lib/crm/surface-info.ts'
import PageHead from '#lib/crm/ui/PageHead.svelte'
import StageChip from '#lib/crm/ui/StageChip.svelte'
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

<PageHead title="Dashboard" note={DASHBOARD_NOTE || undefined} />

<div class="stats">
  <div class="stat">
    <span>Open pipeline</span>
    <strong>{money(openValue)}</strong>
    <small>{openCount} deals</small>
  </div>
  <div class="stat">
    <span>Closing in 30 days</span>
    <strong>{money(data.closingSoon.reduce((sum, deal) => sum + deal.amount, 0))}</strong>
    <small>{data.closingSoon.length} deals</small>
  </div>
  <div class="stat">
    <span>Won</span>
    <strong>{money(won?.value ?? 0)}</strong>
    <small>{won?.count ?? 0} deals</small>
  </div>
</div>

<section class="widgets">
  <FeatureSlot
    session={rough}
    surfaceKey={DASHBOARD_WIDGET.key}
    title="Widgets"
    promptList={DASHBOARD_WIDGET.promptList}
    layout="grid"
  />
</section>

<div class="columns">
  <section class="card">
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

  <section class="card">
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
          <StageChip stage={deal.stage} />
        </li>
      {:else}
        <li class="muted">Nothing is due to close in the next 30 days.</li>
      {/each}
    </ul>
  </section>
</div>

<style>
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.stat,
.card {
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #fff;
}

.stat {
  display: grid;
  gap: 4px;
}

.stat span,
.stat small {
  color: var(--muted);
  font-size: 0.85rem;
}

.stat strong {
  font-size: 1.5rem;
}

.widgets {
  margin-bottom: 20px;
}

.columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(360px, 100%), 1fr));
  gap: 16px;
  align-items: start;
}

h2 {
  margin: 0 0 12px;
  font-size: 1rem;
}

ul {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
}

.bars li {
  display: grid;
  grid-template-columns: 90px 1fr auto;
  align-items: center;
  gap: 10px;
  font-size: 0.9rem;
}

.bar {
  height: 10px;
  border-radius: 5px;
  background: #eef0f4;
  overflow: hidden;
}

.bar span {
  display: block;
  height: 100%;
  border-radius: 5px;
  background: var(--accent);
}

.value small {
  color: var(--muted);
}

.deals li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--line);
}

.deals li:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.deal-main,
.deal-side {
  display: grid;
  min-width: 0;
}

.deal-side {
  text-align: right;
}

.deal-name {
  color: var(--ink);
  font-weight: 600;
  text-decoration: none;
  overflow-wrap: anywhere;
}

small,
.muted {
  color: var(--muted);
  font-size: 0.8rem;
}
</style>

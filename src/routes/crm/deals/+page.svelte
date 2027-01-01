<script lang="ts">
import Handshake from 'phosphor-svelte/lib/Handshake'
import HourglassMedium from 'phosphor-svelte/lib/HourglassMedium'

import type { Deal, Stage } from '#lib/crm/schema.ts'
import type { PageProps } from './$types'

import { getCrm } from '#lib/crm/context.ts'
import { day, money } from '#lib/crm/format.ts'
import { STAGE_LABELS, STAGES } from '#lib/crm/schema.ts'
import { DEALS } from '#lib/crm/surface-info.ts'
import PageHead from '#lib/crm/ui/PageHead.svelte'
import StageChip from '#lib/crm/ui/StageChip.svelte'
import SurfaceFrame from '#lib/crm/ui/SurfaceFrame.svelte'
import BuildButton from '#lib/patterns/BuildButton.svelte'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'

let { data }: PageProps = $props()
const { client, rough } = getCrm()

const columns = $derived(
  STAGES.map((stage) => {
    const deals = data.deals.filter((deal) => deal.stage === stage)
    return {
      stage,
      deals,
      value: deals.reduce((sum, deal) => sum + deal.amount, 0),
    }
  }),
)

let busy = $state('')
let problem = $state('')

// The same call moveDealStage makes for a Feature. The server checks the
// user may move this deal either way.
const move = async (deal: Deal, stage: Stage) => {
  busy = deal.id
  problem = ''
  try {
    await client.moveDealStage({ dealId: deal.id, stage })
  } catch (error) {
    problem =
      error instanceof Error ? error.message : 'Could not move the deal.'
  } finally {
    busy = ''
  }
}
</script>

<svelte:head>
  <title>Deals · Quillfeather CRM</title>
</svelte:head>

<PageHead title="Deals" icon={Handshake}>

  {#snippet actions()}
    <BuildButton session={rough} surfaceKey={DEALS.key} />
    <div class="toggle" role="group" aria-label="Whose deals">
      <a class:on={!data.mine} href="/crm/deals" aria-current={!data.mine ? 'page' : undefined}>Everyone</a>
      <a class:on={data.mine} href="/crm/deals?owner=me" aria-current={data.mine ? 'page' : undefined}>Mine</a>
    </div>
  {/snippet}
</PageHead>

<SurfaceFrame surfaceKey={DEALS.key}>
  <FeatureSlot session={rough} surfaceKey={DEALS.key} promptList={DEALS.promptList} />
</SurfaceFrame>

{#if problem}
  <p class="problem" role="alert">{problem}</p>
{/if}

<div class="board">
  {#each columns as column (column.stage)}
    <section class="column" aria-label={STAGE_LABELS[column.stage]}>
      <h2>
        <StageChip stage={column.stage} />
        <span>{column.deals.length} · {money(column.value)}</span>
      </h2>
      {#each column.deals as deal (deal.id)}
        <article class="deal">
          <a class="account" href="/crm/accounts/{deal.accountId}">{deal.accountName}</a>
          <p class="name">{deal.name}</p>
          <p class="amount">{money(deal.amount)}</p>
          <p class="meta">
            {deal.ownerName} · closes {day(deal.expectedCloseDate)}
            {#if deal.daysInStage > 21}<span class="stuck"><HourglassMedium size="14" weight="bold" aria-hidden="true" /> {deal.daysInStage} days in stage</span>{/if}
          </p>
          {#if deal.canEdit}
            <label class="move">
              <span class="sr">Move {deal.name} to</span>
              <select
                value={deal.stage}
                disabled={busy === deal.id}
                onchange={(event) => move(deal, event.currentTarget.value as Stage)}
              >
                {#each STAGES as stage (stage)}
                  <option value={stage}>{STAGE_LABELS[stage]}</option>
                {/each}
              </select>
            </label>
          {/if}
        </article>
      {:else}
        <p class="empty">No deals</p>
      {/each}
    </section>
  {/each}
</div>

<style>
.toggle {
  display: flex;
  padding: 2px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
}

.toggle a {
  padding: 5px 12px;
  border-radius: 4px;
  color: var(--muted);
  font-size: var(--text-ui);
  text-decoration: none;
}

.toggle a:hover {
  color: var(--ink);
}

.toggle a.on {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 600;
}

.problem {
  max-width: 72ch;
  margin: 0 0 var(--space-4);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--bad);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--bad);
}

.board {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(210px, 100%), 1fr));
  gap: var(--space-6) var(--space-4);
  align-items: start;
}

.column {
  display: grid;
  gap: var(--space-2);
  min-width: 0;
}

h2 {
  --stage-size: var(--text-body);
  --stage-weight: 700;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 2px var(--space-2);
  margin: 0;
  padding-bottom: 6px;
  border-bottom: 2px solid var(--ink);
  font-size: var(--text-body);
}

h2 span {
  color: var(--muted);
  font-size: var(--text-ui);
  font-weight: 400;
}

.deal {
  display: grid;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--line);
  border-radius: var(--radius-panel);
  background: var(--surface);
}

.deal p {
  margin: 0;
}

.account {
  color: var(--ink);
  font-weight: 600;
  line-height: 1.3;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.account:hover {
  text-decoration: underline;
}

.name,
.meta {
  color: var(--muted);
  font-size: var(--text-ui);
}

.deal .amount {
  margin-top: var(--space-2);
  color: var(--ink);
  font-size: var(--text-section);
  font-weight: 700;
}

.stuck {
  display: flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  margin-top: 6px;
  padding: 0 6px;
  border-radius: 4px;
  background: var(--marker-soft);
  color: var(--ink);
  font-weight: 600;
}

.move select {
  width: 100%;
  margin-top: var(--space-3);
  min-height: 32px;
  padding: 4px 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--ink);
  font-size: var(--text-ui);
}

.move select:hover:not(:disabled) {
  border-color: var(--muted);
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.empty {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-ui);
}
</style>

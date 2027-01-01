<script lang="ts">
import type { Deal, Stage } from '#lib/crm/schema.ts'
import type { PageProps } from './$types'

import { DEALS_NOTE } from '#lib/copy.ts'

import { getCrm } from '#lib/crm/context.ts'
import { day, money } from '#lib/crm/format.ts'
import { STAGE_LABELS, STAGES } from '#lib/crm/schema.ts'
import PageHead from '#lib/crm/ui/PageHead.svelte'

let { data }: PageProps = $props()
const { client } = getCrm()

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

<PageHead title="Deals" note={DEALS_NOTE || undefined}>
  {#snippet actions()}
    <div class="toggle" role="group" aria-label="Whose deals">
      <a class:on={!data.mine} href="/crm/deals">Everyone</a>
      <a class:on={data.mine} href="/crm/deals?owner=me">Mine</a>
    </div>
  {/snippet}
</PageHead>

{#if problem}
  <p class="problem" role="alert">{problem}</p>
{/if}

<div class="board">
  {#each columns as column (column.stage)}
    <section class="column" aria-label={STAGE_LABELS[column.stage]}>
      <h2>
        {STAGE_LABELS[column.stage]}
        <span>{column.deals.length} · {money(column.value)}</span>
      </h2>
      {#each column.deals as deal (deal.id)}
        <article class="deal">
          <a class="account" href="/crm/accounts/{deal.accountId}">{deal.accountName}</a>
          <p class="name">{deal.name}</p>
          <p class="amount">{money(deal.amount)}</p>
          <p class="meta">
            {deal.ownerName} · closes {day(deal.expectedCloseDate)}
            {#if deal.daysInStage > 21}<span class="stuck">{deal.daysInStage} days in stage</span>{/if}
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
  padding: 3px;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: #fff;
}

.toggle a {
  padding: 5px 12px;
  border-radius: 7px;
  color: var(--muted);
  font-size: 0.9rem;
  text-decoration: none;
}

.toggle a.on {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 600;
}

.problem {
  margin: 0 0 14px;
  padding: 10px 14px;
  border-radius: 8px;
  background: #fbe6e4;
  color: var(--bad);
}

.board {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  gap: 12px;
  align-items: start;
}

.column {
  display: grid;
  gap: 8px;
  padding: 10px;
  border-radius: 12px;
  background: #eceef2;
  min-width: 0;
}

h2 {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin: 2px 4px 4px;
  font-size: 0.9rem;
}

h2 span {
  color: var(--muted);
  font-weight: 500;
}

.deal {
  display: grid;
  gap: 3px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #fff;
}

.deal p {
  margin: 0;
}

.account {
  color: var(--ink);
  font-weight: 600;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.name,
.meta {
  color: var(--muted);
  font-size: 0.85rem;
}

.amount {
  font-weight: 600;
}

.stuck {
  display: block;
  color: #9a5b00;
  font-weight: 600;
}

.move select {
  width: 100%;
  margin-top: 6px;
  min-height: 32px;
  padding: 4px 8px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #fff;
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.empty {
  margin: 4px;
  color: var(--muted);
  font-size: 0.85rem;
}
</style>

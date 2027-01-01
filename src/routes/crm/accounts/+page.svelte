<script lang="ts">
import Buildings from 'phosphor-svelte/lib/Buildings'

import type { PageProps } from './$types'

import { getCrm } from '#lib/crm/context.ts'
import { day, money } from '#lib/crm/format.ts'
import { ACCOUNTS } from '#lib/crm/surface-info.ts'
import PageHead from '#lib/crm/ui/PageHead.svelte'
import SurfaceFrame from '#lib/crm/ui/SurfaceFrame.svelte'
import BuildButton from '#lib/patterns/BuildButton.svelte'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'

let { data }: PageProps = $props()
const { rough } = getCrm()
</script>

<svelte:head>
  <title>Accounts · Quillfeather CRM</title>
</svelte:head>

<PageHead title="Accounts" icon={Buildings}>
  {#snippet actions()}
    <BuildButton session={rough} surfaceKey={ACCOUNTS.key} />
  {/snippet}
</PageHead>

<SurfaceFrame surfaceKey={ACCOUNTS.key}>
  <FeatureSlot session={rough} surfaceKey={ACCOUNTS.key} promptList={ACCOUNTS.promptList} />
</SurfaceFrame>

<div class="table-wrap">
  <table>
    <thead>
      <tr>
        <th>Account</th>
        <th>Industry</th>
        <th>Owner</th>
        <th class="num">Open deals</th>
        <th>Last note</th>
      </tr>
    </thead>
    <tbody>
      {#each data.accounts as account (account.id)}
        <tr>
          <td>
            <a class="name" href="/crm/accounts/{account.id}">{account.name}</a>
            <small>{account.city}</small>
          </td>
          <td>{account.industry}</td>
          <td>{account.ownerName}</td>
          <td class="num">
            {money(account.openDealValue)}
            <small>{account.openDealCount} {account.openDealCount === 1 ? 'deal' : 'deals'}</small>
          </td>
          <td>{account.lastActivityAt ? day(account.lastActivityAt) : 'None'}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
.table-wrap {
  overflow-x: auto;
  border: 1px solid var(--line);
  border-radius: var(--radius-panel);
  background: var(--surface);
}

table {
  width: 100%;
  min-width: 640px;
  border-collapse: collapse;
  font-size: var(--text-ui);
}

th,
td {
  padding: var(--space-3) var(--space-5);
  border-bottom: 1px solid var(--line);
  text-align: left;
  vertical-align: top;
}

th {
  border-bottom-color: var(--ink);
  color: var(--ink);
  font-size: var(--text-meta);
  font-weight: 600;
}

tbody tr:hover {
  background: var(--paper);
}

tbody tr:last-child td {
  border-bottom: 0;
}

.num {
  text-align: right;
}

.name {
  color: var(--ink);
  font-weight: 600;
  text-decoration: none;
}

.name:hover {
  text-decoration: underline;
}

small {
  display: block;
  color: var(--muted);
  font-size: var(--text-meta);
}
</style>

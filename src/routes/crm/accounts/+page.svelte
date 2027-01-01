<script lang="ts">
import type { PageProps } from './$types'

import { day, money } from '#lib/crm/format.ts'
import PageHead from '#lib/crm/ui/PageHead.svelte'

let { data }: PageProps = $props()
</script>

<svelte:head>
  <title>Accounts · Quillfeather CRM</title>
</svelte:head>

<PageHead title="Accounts" sub="{data.accounts.length} accounts" />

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
  border-radius: 12px;
  background: #fff;
}

table {
  width: 100%;
  min-width: 640px;
  border-collapse: collapse;
  font-size: 0.9rem;
}

th,
td {
  padding: 10px 14px;
  border-bottom: 1px solid var(--line);
  text-align: left;
  vertical-align: top;
}

th {
  color: var(--muted);
  font-size: 0.8rem;
  font-weight: 600;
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

small {
  display: block;
  color: var(--muted);
  font-size: 0.8rem;
}
</style>

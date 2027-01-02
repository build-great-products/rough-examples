<script lang="ts">
import Buildings from 'phosphor-svelte/lib/Buildings'

import type { PageProps } from './$types'

import { getCrm } from '#lib/crm/context.ts'
import { ACCOUNT_PAGE, ACCOUNT_PANEL } from '#lib/crm/surface-info.ts'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'
import PageHead from '#lib/patterns/PageHead.svelte'
import SurfaceFrame from '#lib/patterns/SurfaceFrame.svelte'

// The account's name and details stay in the page head; the body is the
// account page Surface, with the panel Surface beside it. Features on both
// get the account from watchCurrentAccount.

let { data }: PageProps = $props()
const { client, rough } = getCrm()

// Tell watchCurrentAccount which account is open, and that none is once
// the visitor leaves.
$effect(() => {
  client.currentAccountId.set(data.account.id)
  return () => client.currentAccountId.set(null)
})

const account = $derived(data.account)
</script>

<svelte:head>
  <title>{account.name} · Quillfeather CRM</title>
</svelte:head>

<a class="crumb" href="/crm/accounts">Accounts</a>
<PageHead
  title={account.name}
  icon={Buildings}
  sub="{account.industry} · {account.city} · Owner: {account.ownerName}"
/>

<div class="layout">
  <div class="main">
    <SurfaceFrame surfaceKey={ACCOUNT_PAGE.key}>
      <FeatureSlot session={rough} surfaceKey={ACCOUNT_PAGE.key} promptList={ACCOUNT_PAGE.promptList} />
    </SurfaceFrame>
  </div>

  <aside class="panel">
    <SurfaceFrame surfaceKey={ACCOUNT_PANEL.key}>
      <FeatureSlot
        session={rough}
        surfaceKey={ACCOUNT_PANEL.key}
        title="Panel"
        promptList={ACCOUNT_PANEL.promptList}
      />
    </SurfaceFrame>
  </aside>
</div>

<style>
.crumb {
  display: inline-block;
  margin-bottom: var(--space-1);
  color: var(--muted);
  font-size: var(--text-ui);
  text-decoration: underline;
  text-decoration-color: var(--line);
}

.crumb:hover {
  color: var(--ink);
  text-decoration-color: currentColor;
}

.layout {
  display: grid;
  gap: var(--space-6);
}

@media (min-width: 1100px) {
  .layout {
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: var(--space-6);
    align-items: start;
  }
}

.main,
.panel {
  min-width: 0;
}
</style>

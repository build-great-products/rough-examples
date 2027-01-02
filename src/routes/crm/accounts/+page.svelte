<script lang="ts">
import Buildings from 'phosphor-svelte/lib/Buildings'

import { getCrm } from '#lib/crm/context.ts'
import { ACCOUNTS } from '#lib/crm/surface-info.ts'
import BuildButton from '#lib/patterns/BuildButton.svelte'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'
import PageHead from '#lib/patterns/PageHead.svelte'
import SurfaceFrame from '#lib/patterns/SurfaceFrame.svelte'

// The page body is the Accounts Surface: the account list is a Feature.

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

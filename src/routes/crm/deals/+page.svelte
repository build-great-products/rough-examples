<script lang="ts">
import Handshake from 'phosphor-svelte/lib/Handshake'

import { getCrm } from '#lib/crm/context.ts'
import { DEALS } from '#lib/crm/surface-info.ts'
import BuildButton from '#lib/patterns/BuildButton.svelte'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'
import PageHead from '#lib/patterns/PageHead.svelte'
import SurfaceFrame from '#lib/patterns/SurfaceFrame.svelte'

// The page body is the Deals Surface: the deal board is a Feature.

const { rough } = getCrm()
</script>

<svelte:head>
  <title>Deals · Quillfeather CRM</title>
</svelte:head>

<PageHead title="Deals" icon={Handshake}>
  {#snippet actions()}
    <BuildButton session={rough} surfaceKey={DEALS.key} />
  {/snippet}
</PageHead>

<SurfaceFrame surfaceKey={DEALS.key}>
  <FeatureSlot session={rough} surfaceKey={DEALS.key} promptList={DEALS.promptList} />
</SurfaceFrame>

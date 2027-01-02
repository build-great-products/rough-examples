<script lang="ts">
import Stamp from 'phosphor-svelte/lib/Stamp'

import { getHr } from '#lib/hr/context.ts'
import { APPROVALS } from '#lib/hr/surface-info.ts'
import BuildButton from '#lib/patterns/BuildButton.svelte'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'
import PageHead from '#lib/patterns/PageHead.svelte'
import SurfaceFrame from '#lib/patterns/SurfaceFrame.svelte'

// The page body is the Approvals Surface: the approval queue is a Feature,
// and approving or declining goes through the server's permission checks.

const { rough } = getHr()
</script>

<svelte:head>
  <title>Approvals · Brambleway</title>
</svelte:head>

<PageHead title="Approvals" icon={Stamp}>
  {#snippet actions()}
    <BuildButton session={rough} surfaceKey={APPROVALS.key} />
  {/snippet}
</PageHead>

<SurfaceFrame surfaceKey={APPROVALS.key}>
  <FeatureSlot session={rough} surfaceKey={APPROVALS.key} promptList={APPROVALS.promptList} />
</SurfaceFrame>

<script lang="ts">
import ChartBar from 'phosphor-svelte/lib/ChartBar'

import { getCrm } from '#lib/crm/context.ts'
import { REPORTS } from '#lib/crm/surface-info.ts'
import PageHead from '#lib/crm/ui/PageHead.svelte'
import SurfaceFrame from '#lib/crm/ui/SurfaceFrame.svelte'
import BuildButton from '#lib/patterns/BuildButton.svelte'
import FeatureGallery from '#lib/patterns/FeatureGallery.svelte'

const { rough } = getCrm()
</script>

<svelte:head>
  <title>Reports · Quillfeather CRM</title>
</svelte:head>

<PageHead title="Reports" icon={ChartBar} sub="Reports your team built with Rough. Open one, or build your own.">
  {#snippet actions()}
    <BuildButton session={rough} surfaceKey={REPORTS.key} label="Build a report" />
  {/snippet}
</PageHead>

<SurfaceFrame surfaceKey={REPORTS.key}>
  <FeatureGallery
    session={rough}
    surfaceKey={REPORTS.key}
    promptList={REPORTS.promptList}
    href={(feature) => `/crm/reports/${feature.id}`}
  />
</SurfaceFrame>

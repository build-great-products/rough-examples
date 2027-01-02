<script lang="ts">
import ChartBar from 'phosphor-svelte/lib/ChartBar'

import { getCrm } from '#lib/crm/context.ts'
import { REPORTS } from '#lib/crm/surface-info.ts'
import BuildButton from '#lib/patterns/BuildButton.svelte'
import FeatureGallery from '#lib/patterns/FeatureGallery.svelte'
import PageHead from '#lib/patterns/PageHead.svelte'
import SurfaceFrame from '#lib/patterns/SurfaceFrame.svelte'

const { rough } = getCrm()
</script>

<svelte:head>
  <title>Reports · Quillfeather CRM</title>
</svelte:head>

<PageHead title="Reports" icon={ChartBar}>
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

<script lang="ts">
import { REPORTS_NOTE } from '#lib/copy.ts'

import { getCrm } from '#lib/crm/context.ts'
import { REPORTS } from '#lib/crm/surface-info.ts'
import PageHead from '#lib/crm/ui/PageHead.svelte'
import BuildButton from '#lib/patterns/BuildButton.svelte'
import FeatureGallery from '#lib/patterns/FeatureGallery.svelte'

const { rough } = getCrm()
</script>

<svelte:head>
  <title>Reports · Quillfeather CRM</title>
</svelte:head>

<PageHead title="Reports" note={REPORTS_NOTE}>
  {#snippet actions()}
    <BuildButton session={rough} surfaceKey={REPORTS.key} label="Build a report" />
  {/snippet}
</PageHead>

<FeatureGallery
  session={rough}
  surfaceKey={REPORTS.key}
  promptList={REPORTS.promptList}
  href={(feature) => `/crm/reports/${feature.id}`}
/>

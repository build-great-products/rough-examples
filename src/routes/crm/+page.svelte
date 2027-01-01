<script lang="ts">
import SquaresFour from 'phosphor-svelte/lib/SquaresFour'

import { getCrm } from '#lib/crm/context.ts'
import { DASHBOARD_WIDGET } from '#lib/crm/surface-info.ts'
import PageHead from '#lib/crm/ui/PageHead.svelte'
import SurfaceFrame from '#lib/crm/ui/SurfaceFrame.svelte'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'

// The whole dashboard is the widget Surface: every tile on it is a Feature.

const { rough } = getCrm()
</script>

<svelte:head>
  <title>Dashboard · Quillfeather CRM</title>
</svelte:head>

<PageHead title="Dashboard" icon={SquaresFour} />

<SurfaceFrame surfaceKey={DASHBOARD_WIDGET.key}>
  <FeatureSlot
    session={rough}
    surfaceKey={DASHBOARD_WIDGET.key}
    title="Widgets"
    promptList={DASHBOARD_WIDGET.promptList}
    layout="grid"
  />
</SurfaceFrame>

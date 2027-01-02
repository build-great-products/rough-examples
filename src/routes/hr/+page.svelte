<script lang="ts">
import House from 'phosphor-svelte/lib/House'

import { getHr } from '#lib/hr/context.ts'
import { DASHBOARD_WIDGET } from '#lib/hr/surface-info.ts'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'
import PageHead from '#lib/patterns/PageHead.svelte'
import SurfaceFrame from '#lib/patterns/SurfaceFrame.svelte'

// The home page is the widget Surface: every tile on it is a Feature.

const { rough } = getHr()
</script>

<svelte:head>
  <title>Home · Brambleway</title>
</svelte:head>

<PageHead title="Home" icon={House} />

<SurfaceFrame surfaceKey={DASHBOARD_WIDGET.key}>
  <FeatureSlot
    session={rough}
    surfaceKey={DASHBOARD_WIDGET.key}
    title="Widgets"
    promptList={DASHBOARD_WIDGET.promptList}
    layout="grid"
  />
</SurfaceFrame>

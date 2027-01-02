<script lang="ts">
import UserCircle from 'phosphor-svelte/lib/UserCircle'

import type { PageProps } from './$types'

import { getHr } from '#lib/hr/context.ts'
import { EMPLOYMENT_LABELS, formatLongDate } from '#lib/hr/format.ts'
import { EMPLOYEE_PANEL } from '#lib/hr/surface-info.ts'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'
import PageHead from '#lib/patterns/PageHead.svelte'
import SurfaceFrame from '#lib/patterns/SurfaceFrame.svelte'

// The profile itself is the app's own. Beside it, the profile panel
// Surface: its Features get this person from watchCurrentEmployee.

let { data }: PageProps = $props()
const { client, rough } = getHr()

$effect(() => {
  client.currentEmployeeId.set(data.person.id)
  return () => client.currentEmployeeId.set(null)
})

const person = $derived(data.person)
</script>

<svelte:head>
  <title>{person.name} · Brambleway</title>
</svelte:head>

<a class="crumb" href="/hr/people">People</a>
<PageHead title={person.name} icon={UserCircle} sub="{person.jobTitle} · {person.siteName}" />

<div class="layout">
  <section class="card" aria-label="Details">
    <dl>
      <div>
        <dt>Manager</dt>
        <dd>
          {#if person.managerId && person.managerName}
            <a href="/hr/people/{person.managerId}">{person.managerName}</a>
          {:else}
            None
          {/if}
        </dd>
      </div>
      <div>
        <dt>Site</dt>
        <dd>{person.siteName}</dd>
      </div>
      <div>
        <dt>Employment</dt>
        <dd>{EMPLOYMENT_LABELS[person.employmentType]}</dd>
      </div>
      <div>
        <dt>Started</dt>
        <dd>{formatLongDate(person.startDate)}</dd>
      </div>
      <div>
        <dt>Email</dt>
        <dd><a href="mailto:{person.email}">{person.email}</a></dd>
      </div>
      <div>
        <dt>Phone</dt>
        <dd>{person.phone}</dd>
      </div>
    </dl>
  </section>

  <aside class="panel">
    <SurfaceFrame surfaceKey={EMPLOYEE_PANEL.key}>
      <FeatureSlot session={rough} surfaceKey={EMPLOYEE_PANEL.key} title="Panel" promptList={EMPLOYEE_PANEL.promptList} />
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
  align-items: start;
}

.card {
  padding: var(--space-2) var(--space-5);
  border: 1px solid var(--line);
  border-radius: var(--radius-panel);
  background: var(--surface);
}

dl {
  margin: 0;
}

dl div {
  display: grid;
  grid-template-columns: 120px minmax(0, 1fr);
  gap: var(--space-3);
  padding: var(--space-3) 0;
}

dl div + div {
  border-top: 1px solid var(--line);
}

dt {
  color: var(--muted);
  font-size: var(--text-ui);
}

dd {
  margin: 0;
  overflow-wrap: anywhere;
}

dd a {
  color: var(--accent);
}

.panel {
  min-width: 0;
}

@media (min-width: 1100px) {
  .layout {
    grid-template-columns: minmax(0, 1fr) 340px;
  }
}

@media (max-width: 479px) {
  .card {
    padding: var(--space-1) var(--space-4);
  }

  dl div {
    grid-template-columns: 96px minmax(0, 1fr);
  }
}
</style>

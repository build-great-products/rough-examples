<script lang="ts">
import type { Stage } from '#lib/crm/schema.ts'

import { OPEN_STAGES, STAGE_LABELS } from '#lib/crm/schema.ts'

// A deal's stage as a step along the four open stages, with its name.
// Won fills every step; lost fills none. The name is always written out,
// so the steps and colour are never the only cue.

let { stage }: { stage: Stage } = $props()

const reached = $derived(
  stage === 'won'
    ? OPEN_STAGES.length
    : (OPEN_STAGES as readonly string[]).indexOf(stage) + 1,
)
</script>

<span class="stage {stage}">
  <span class="steps" aria-hidden="true">
    {#each OPEN_STAGES as step, index (step)}
      <span class="step" class:on={index < reached}></span>
    {/each}
  </span>
  {STAGE_LABELS[stage]}
</span>

<style>
.stage {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--ink);
  font-size: var(--stage-size, var(--text-meta));
  font-weight: var(--stage-weight, 500);
  white-space: nowrap;
}

.steps {
  display: inline-flex;
  gap: 2px;
}

.step {
  width: 6px;
  height: 10px;
  border-radius: 1px;
  background: var(--line);
}

.step.on {
  background: var(--accent);
}

.won {
  color: var(--ok);
}

.lost {
  color: var(--bad);
}
</style>

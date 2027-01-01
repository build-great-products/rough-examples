<script lang="ts">
import type { Stage } from '#lib/crm/schema.ts'

import { STAGE_LABELS } from '#lib/crm/schema.ts'

let { stage }: { stage: Stage } = $props()
</script>

<span class="chip {stage}">{STAGE_LABELS[stage]}</span>

<style>
.chip {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  background: #eef0f4;
  color: #3d4250;
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
}

.qualified {
  background: #e7f0fb;
  color: #1f4f8a;
}

.proposal {
  background: #f3ecfb;
  color: #5b2f8f;
}

.negotiation {
  background: #fdf1dc;
  color: #7a4a05;
}

.won {
  background: #e3f4e7;
  color: #1f6b34;
}

.lost {
  background: #fbe6e4;
  color: #8f2820;
}
</style>

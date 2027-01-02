<script lang="ts">
import type { LeaveStatus, LeaveType } from '#lib/hr/schema.ts'

import { LEAVE_TYPE_LABELS, STATUS_LABELS } from '#lib/hr/format.ts'

// A small label for a leave type or a request's status, in its colour.

let { type, status }: { type?: LeaveType; status?: LeaveStatus } = $props()
</script>

{#if type}
  <span class="tag {type}">{LEAVE_TYPE_LABELS[type]}</span>
{:else if status}
  <span class="tag {status}">{STATUS_LABELS[status]}</span>
{/if}

<style>
.tag {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: var(--text-meta);
  font-weight: 650;
  line-height: 1.5;
  white-space: nowrap;
}

.annual {
  background: var(--annual-soft);
  color: var(--annual);
}

.personal {
  background: var(--personal-soft);
  color: var(--personal);
}

.unpaid {
  background: var(--unpaid-soft);
  color: var(--unpaid);
}

.pending {
  box-shadow: inset 0 0 0 1px var(--line);
  background: var(--surface);
  color: var(--ink);
}

.approved {
  background: var(--ok-soft);
  color: var(--ok);
}

.declined {
  background: var(--bad-soft);
  color: var(--bad);
}
</style>

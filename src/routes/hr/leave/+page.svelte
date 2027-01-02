<script lang="ts">
import AirplaneTilt from 'phosphor-svelte/lib/AirplaneTilt'

import type { LeaveType } from '#lib/hr/schema.ts'
import type { PageProps } from './$types'

import { getHr } from '#lib/hr/context.ts'
import { formatDays, formatRange, LEAVE_TYPE_LABELS } from '#lib/hr/format.ts'
import { LEAVE_TYPES, NOTE_MAX } from '#lib/hr/schema.ts'
import { LEAVE_CHECKS } from '#lib/hr/surface-info.ts'
import Tag from '#lib/hr/ui/Tag.svelte'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'
import PageHead from '#lib/patterns/PageHead.svelte'
import SurfaceFrame from '#lib/patterns/SurfaceFrame.svelte'

// The leave form is the app's own, and so is sending it. Beside it, the
// leave checks Surface: its Features follow the form as the visitor fills
// it in, through watchDraftLeaveRequest, and can't change or send it.

let { data }: PageProps = $props()
const { client, rough } = getHr()

let leaveType = $state<LeaveType>('annual')
let startDate = $state('')
let endDate = $state('')
let note = $state('')
let sending = $state(false)
let message = $state<{ ok: boolean; text: string } | null>(null)

// Tell watchDraftLeaveRequest about every change to the form, and that the
// form is gone once the visitor leaves the page.
$effect(() => {
  client.leaveForm.set({ leaveType, startDate, endDate, note })
})
$effect(() => () => client.leaveForm.set(null))

const send = async (event: SubmitEvent) => {
  event.preventDefault()
  sending = true
  message = null
  try {
    const sent = await client.submitLeave({
      leaveType,
      startDate,
      endDate,
      note,
    })
    message = {
      ok: true,
      text: `Sent to your manager: ${formatDays(sent.workingDays)} of ${LEAVE_TYPE_LABELS[sent.leaveType].toLowerCase()} leave.`,
    }
    startDate = ''
    endDate = ''
    note = ''
  } catch (error) {
    message = { ok: false, text: (error as Error).message }
  } finally {
    sending = false
  }
}

const balances = $derived(data.me.balances)
const pending = $derived(
  data.requests
    .filter((request) => request.status === 'pending')
    .reduce((sum, request) => sum + request.workingDays, 0),
)
</script>

<svelte:head>
  <title>Leave · Brambleway</title>
</svelte:head>

<PageHead title="Leave" icon={AirplaneTilt} />

<dl class="balances">
  <div>
    <dt>Annual leave</dt>
    <dd>{balances === null ? 'None' : formatDays(balances.annual)}</dd>
  </div>
  <div>
    <dt>Personal leave</dt>
    <dd>{balances === null ? 'None' : formatDays(balances.personal)}</dd>
  </div>
  <div>
    <dt>Pending</dt>
    <dd>{formatDays(pending)}</dd>
  </div>
</dl>

<div class="request">
  <form class="card" onsubmit={send}>
    <h2>Request leave</h2>
    <fieldset class="types">
      <legend>Type</legend>
      {#each LEAVE_TYPES as type (type)}
        <label class="type" class:on={leaveType === type}>
          <input type="radio" name="leaveType" value={type} bind:group={leaveType}>
          {LEAVE_TYPE_LABELS[type]}
        </label>
      {/each}
    </fieldset>
    <div class="dates">
      <label>
        <span>From</span>
        <input type="date" bind:value={startDate} required>
      </label>
      <label>
        <span>To</span>
        <input type="date" bind:value={endDate} min={startDate || undefined} required>
      </label>
    </div>
    <label>
      <span>Note for your manager <small>optional</small></span>
      <textarea rows="3" maxlength={NOTE_MAX} bind:value={note}></textarea>
    </label>
    <div class="actions">
      <button type="submit" disabled={sending}>{sending ? 'Sending...' : 'Send request'}</button>
      {#if message}
        <p class="message" class:bad={!message.ok} role="status">{message.text}</p>
      {/if}
    </div>
  </form>

  <aside class="checks">
    <SurfaceFrame surfaceKey={LEAVE_CHECKS.key}>
      <FeatureSlot session={rough} surfaceKey={LEAVE_CHECKS.key} title="Checks" promptList={LEAVE_CHECKS.promptList} />
    </SurfaceFrame>
  </aside>
</div>

<section class="mine" aria-labelledby="mine-title">
  <h2 id="mine-title">Your requests</h2>
  {#if data.requests.length === 0}
    <p class="muted">None yet.</p>
  {:else}
    <ul class="rows" role="list">
      {#each data.requests as request (request.id)}
        <li class="row">
          <span class="when">
            <strong>{formatRange(request.startDate, request.endDate)}</strong>
            <small>{formatDays(request.workingDays)}</small>
          </span>
          <span class="kind"><Tag type={request.leaveType} /></span>
          <span class="state">
            <Tag status={request.status} />
            {#if request.decidedByName}<small>by {request.decidedByName}</small>{/if}
          </span>
          {#if request.declineReason}
            <p class="reason">{request.declineReason}</p>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
.balances {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0 0 var(--space-6);
}

.balances div {
  padding: var(--space-3) var(--space-4);
  border-left: 3px solid var(--line);
}

.balances div:first-child {
  border-left-color: var(--annual);
}

.balances div:nth-child(2) {
  border-left-color: var(--personal);
}

dt {
  color: var(--muted);
  font-size: var(--text-meta);
  font-weight: 550;
}

dd {
  margin: 2px 0 0;
  font-size: var(--text-figure);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.15;
}

.request {
  display: grid;
  gap: var(--space-6);
  align-items: start;
}

.card {
  display: grid;
  gap: var(--space-4);
  padding: var(--space-5);
  border: 1px solid var(--line);
  border-radius: var(--radius-panel);
  background: var(--surface);
}

h2 {
  margin: 0;
  font-size: var(--text-section);
}

fieldset {
  margin: 0;
  padding: 0;
  border: 0;
}

legend,
label > span {
  display: block;
  margin-bottom: 6px;
  padding: 0;
  font-size: var(--text-ui);
  font-weight: 650;
}

label small {
  color: var(--muted);
  font-weight: 450;
}

.types {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.types legend {
  float: left;
  width: 100%;
}

.type {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px 7px 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  font-size: var(--text-ui);
  font-weight: 550;
  cursor: pointer;
}

.type:hover {
  border-color: var(--muted);
}

.type.on {
  border-color: var(--ink);
  box-shadow: inset 0 0 0 1px var(--ink);
}

.type input {
  margin: 0;
  accent-color: var(--ink);
}

.dates {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
}

input[type="date"],
textarea {
  width: 100%;
  min-height: 40px;
  padding: 7px 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--ink);
  font: inherit;
  font-size: var(--text-ui);
}

textarea {
  min-height: 0;
  resize: vertical;
}

input:hover,
textarea:hover {
  border-color: var(--muted);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

button {
  min-height: 40px;
  padding: 8px 18px;
  border: 0;
  border-radius: var(--radius);
  background: var(--accent);
  color: #fff;
  font: inherit;
  font-size: var(--text-ui);
  font-weight: 700;
  cursor: pointer;
}

button:hover:not(:disabled) {
  filter: brightness(0.9);
}

button:disabled {
  opacity: 0.6;
  cursor: default;
}

.message {
  margin: 0;
  color: var(--ok);
  font-size: var(--text-ui);
  font-weight: 550;
}

.message.bad {
  color: var(--bad);
}

.checks {
  min-width: 0;
}

.mine {
  margin-top: var(--space-7);
}

.mine h2 {
  margin-bottom: var(--space-3);
}

.rows {
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--line);
}

.row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-1) var(--space-4);
  align-items: center;
  padding: var(--space-3) 0;
  border-bottom: 1px solid var(--line);
}

.when {
  display: grid;
}

.when small,
.state small {
  color: var(--muted);
  font-size: var(--text-meta);
}

.kind {
  justify-self: end;
}

.state {
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  gap: var(--space-2);
}

.reason {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--muted);
  font-size: var(--text-ui);
}

.muted {
  color: var(--muted);
}

@media (min-width: 720px) {
  .row {
    grid-template-columns: minmax(0, 1.4fr) 110px minmax(0, 1fr);
  }

  .kind {
    justify-self: start;
  }

  .state {
    grid-column: auto;
  }

  .reason {
    grid-column: 1 / -1;
  }
}

@media (min-width: 1100px) {
  .request {
    grid-template-columns: minmax(0, 1fr) 340px;
  }
}

@media (max-width: 479px) {
  .balances {
    gap: var(--space-2);
  }

  .balances div {
    padding: var(--space-1) var(--space-2) var(--space-1) var(--space-3);
  }

  dd {
    font-size: 1.125rem;
    white-space: nowrap;
  }

  .card {
    padding: var(--space-4);
  }
}
</style>

<script lang="ts">
import Clock from 'phosphor-svelte/lib/Clock'
import { untrack } from 'svelte'

import type { PageProps } from './$types'

import { getHr } from '#lib/hr/context.ts'
import { formatDay, formatHours } from '#lib/hr/format.ts'
import { SHIFT_CHECKS } from '#lib/hr/surface-info.ts'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'
import PageHead from '#lib/patterns/PageHead.svelte'
import SurfaceFrame from '#lib/patterns/SurfaceFrame.svelte'

// The shift form is the app's own, and so is saving it. Beside it, the
// timesheet checks Surface: its Features follow the form through
// watchDraftShift and check it against the pay rules as the visitor types.

let { data }: PageProps = $props()
const { client, rough } = getHr()

const BREAKS = [0, 15, 30, 45, 60]

// Starts on today; the visitor can pick another day.
let date = $state(untrack(() => data.today))
let startTime = $state('')
let endTime = $state('')
let breakMinutes = $state(30)
let saving = $state(false)
let problem = $state('')

$effect(() => {
  client.shiftForm.set({ date, startTime, endTime, breakMinutes })
})
$effect(() => () => client.shiftForm.set(null))

const save = async (event: SubmitEvent) => {
  event.preventDefault()
  saving = true
  problem = ''
  try {
    await client.addShift({ date, startTime, endTime, breakMinutes })
    startTime = ''
    endTime = ''
  } catch (error) {
    problem = (error as Error).message
  } finally {
    saving = false
  }
}

const total = $derived(
  data.shifts.reduce((sum, shift) => sum + shift.paidHours, 0),
)
</script>

<svelte:head>
  <title>Timesheet · Brambleway</title>
</svelte:head>

<PageHead title="Timesheet" icon={Clock} />

<div class="log">
  <form class="card" onsubmit={save}>
    <h2>Log a shift</h2>
    <div class="fields">
      <label class="date">
        <span>Date</span>
        <input type="date" bind:value={date} required>
      </label>
      <label>
        <span>Start</span>
        <input type="time" bind:value={startTime} required>
      </label>
      <label>
        <span>End</span>
        <input type="time" bind:value={endTime} required>
      </label>
      <label>
        <span>Unpaid break</span>
        <select bind:value={breakMinutes}>
          {#each BREAKS as minutes (minutes)}
            <option value={minutes}>{minutes === 0 ? 'None' : `${minutes} min`}</option>
          {/each}
        </select>
      </label>
    </div>
    <div class="actions">
      <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Add shift'}</button>
      {#if problem}<p class="bad" role="status">{problem}</p>{/if}
    </div>
  </form>

  <aside class="checks">
    <SurfaceFrame surfaceKey={SHIFT_CHECKS.key}>
      <FeatureSlot session={rough} surfaceKey={SHIFT_CHECKS.key} title="Checks" promptList={SHIFT_CHECKS.promptList} />
    </SurfaceFrame>
  </aside>
</div>

<section class="week" aria-labelledby="week-title">
  <h2 id="week-title">This week</h2>
  <table>
    <thead>
      <tr>
        <th scope="col">Day</th>
        <th scope="col">Hours</th>
        <th scope="col" class="num">Break</th>
        <th scope="col" class="num">Paid</th>
      </tr>
    </thead>
    <tbody>
      {#each data.shifts as shift (shift.id)}
        <tr>
          <td>{formatDay(shift.date)}</td>
          <td>{shift.startTime} to {shift.endTime}</td>
          <td class="num">{shift.breakMinutes} min</td>
          <td class="num">{formatHours(shift.paidHours)}</td>
        </tr>
      {:else}
        <tr><td colspan="4" class="muted">No shifts logged this week.</td></tr>
      {/each}
    </tbody>
    <tfoot>
      <tr>
        <th scope="row" colspan="3">Total</th>
        <td class="num">{formatHours(Math.round(total * 100) / 100)}</td>
      </tr>
    </tfoot>
  </table>
</section>

<style>
.log {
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

.fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
}

.date {
  grid-column: 1 / -1;
}

label > span {
  display: block;
  margin-bottom: 6px;
  font-size: var(--text-ui);
  font-weight: 650;
}

input,
select {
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

input:hover,
select:hover {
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

.bad {
  margin: 0;
  color: var(--bad);
  font-size: var(--text-ui);
}

.checks {
  min-width: 0;
}

.week {
  margin-top: var(--space-7);
}

.week h2 {
  margin-bottom: var(--space-3);
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-ui);
}

th,
td {
  padding: var(--space-3) var(--space-2);
  border-bottom: 1px solid var(--line);
  text-align: left;
}

th:first-child,
td:first-child {
  padding-left: 0;
}

th:last-child,
td:last-child {
  padding-right: 0;
}

thead th {
  color: var(--muted);
  font-size: var(--text-meta);
  font-weight: 600;
}

tfoot th,
tfoot td {
  border-bottom: 0;
  font-weight: 700;
}

.num {
  text-align: right;
}

.muted {
  color: var(--muted);
}

@media (min-width: 480px) {
  .fields {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 1100px) {
  .log {
    grid-template-columns: minmax(0, 1fr) 340px;
  }
}

@media (max-width: 479px) {
  .card {
    padding: var(--space-4);
  }
}
</style>

<script lang="ts">
import type { PageProps } from './$types'

import { ACCOUNT_NOTE } from '#lib/copy.ts'

import { getCrm } from '#lib/crm/context.ts'
import { day, initials, money } from '#lib/crm/format.ts'
import { NOTE_MAX } from '#lib/crm/schema.ts'
import { ACCOUNT_PANEL } from '#lib/crm/surface-info.ts'
import PageHead from '#lib/crm/ui/PageHead.svelte'
import StageChip from '#lib/crm/ui/StageChip.svelte'
import FeatureSlot from '#lib/patterns/FeatureSlot.svelte'

let { data }: PageProps = $props()
const { client, rough } = getCrm()

// Tell watchCurrentAccount which account is open, and that none is once
// the visitor leaves.
$effect(() => {
  client.currentAccountId.set(data.account.id)
  return () => client.currentAccountId.set(null)
})

const account = $derived(data.account)
const openValue = $derived(
  account.openDeals.reduce((sum, deal) => sum + deal.amount, 0),
)

let body = $state('')
let saving = $state(false)
let problem = $state('')

// The same call addNote makes for a Feature.
const addNote = async (event: SubmitEvent) => {
  event.preventDefault()
  saving = true
  problem = ''
  try {
    await client.addNote({ accountId: account.id, body })
    body = ''
  } catch (error) {
    problem = error instanceof Error ? error.message : 'Could not add the note.'
  } finally {
    saving = false
  }
}
</script>

<svelte:head>
  <title>{account.name} · Quillfeather CRM</title>
</svelte:head>

<a class="crumb" href="/crm/accounts">Accounts</a>
<PageHead
  title={account.name}
  sub="{account.industry} · {account.city} · Owner: {account.ownerName}"
  note={ACCOUNT_NOTE || undefined}
/>

<div class="layout">
  <div class="main">
    <section class="card">
      <h2>Open deals <span>{money(openValue)}</span></h2>
      <ul class="rows" role="list">
        {#each account.openDeals as deal (deal.id)}
          <li>
            <div class="grow">
              <strong>{deal.name}</strong>
              <small>{deal.ownerName} · closes {day(deal.expectedCloseDate)} · {deal.daysInStage} days in stage</small>
            </div>
            <strong>{money(deal.amount)}</strong>
            <StageChip stage={deal.stage} />
          </li>
        {:else}
          <li class="muted">No open deals.</li>
        {/each}
      </ul>
    </section>

    <section class="card">
      <h2>Contacts</h2>
      <ul class="rows" role="list">
        {#each account.contacts as person (person.id)}
          <li>
            <span class="avatar" aria-hidden="true">{initials(person.name)}</span>
            <div class="grow">
              <strong>{person.name}</strong>
              <small>{person.title}</small>
            </div>
            <div class="contact">
              <small>{person.email}</small>
              <small>{person.phone}</small>
            </div>
          </li>
        {/each}
      </ul>
    </section>

    <section class="card">
      <h2>Notes</h2>
      <form onsubmit={addNote}>
        <label class="sr" for="note">Add a note</label>
        <textarea id="note" rows="3" bind:value={body} maxlength={NOTE_MAX} required placeholder="Add a note"></textarea>
        <div class="form-row">
          {#if problem}<span class="problem" role="alert">{problem}</span>{/if}
          <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Add note'}</button>
        </div>
      </form>
      <ul class="notes" role="list">
        {#each account.recentNotes as note (note.id)}
          <li>
            <p>{note.body}</p>
            <small>{note.authorName} · {day(note.createdAt)}</small>
          </li>
        {:else}
          <li class="muted">No notes yet.</li>
        {/each}
      </ul>
    </section>
  </div>

  <aside class="panel">
    <FeatureSlot
      session={rough}
      surfaceKey={ACCOUNT_PANEL.key}
      title="Panel"
      promptList={ACCOUNT_PANEL.promptList}
    />
  </aside>
</div>

<style>
.crumb {
  display: inline-block;
  margin-bottom: 6px;
  color: var(--muted);
  font-size: 0.85rem;
  text-decoration: none;
}

.layout {
  display: grid;
  gap: 20px;
}

@media (min-width: 1100px) {
  .layout {
    grid-template-columns: minmax(0, 1fr) 360px;
    align-items: start;
  }
}

.main {
  display: grid;
  gap: 16px;
  min-width: 0;
}

.card {
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #fff;
}

h2 {
  display: flex;
  justify-content: space-between;
  margin: 0 0 12px;
  font-size: 1rem;
}

h2 span {
  color: var(--muted);
  font-weight: 500;
}

ul {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
}

.rows li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.grow {
  display: grid;
  flex: 1 1 200px;
  min-width: 0;
}

.contact {
  display: grid;
  text-align: right;
}

.avatar {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #e3e6f5;
  color: var(--accent);
  font-size: 0.75rem;
  font-weight: 700;
}

small,
.muted {
  color: var(--muted);
  font-size: 0.8rem;
  overflow-wrap: anywhere;
}

form {
  display: grid;
  gap: 8px;
  margin-bottom: 14px;
}

textarea {
  width: 100%;
  min-height: 0;
  padding: 8px 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  font: inherit;
  resize: vertical;
}

.form-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}

.problem {
  color: var(--bad);
  font-size: 0.85rem;
}

button {
  min-height: 36px;
  padding: 6px 14px;
  border: 0;
  border-radius: 8px;
  background: var(--accent);
  color: #fff;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.notes li {
  display: grid;
  gap: 2px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}

.notes p {
  margin: 0;
  overflow-wrap: anywhere;
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.panel {
  min-width: 0;
}
</style>

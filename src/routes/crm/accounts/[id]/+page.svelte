<script lang="ts">
import AddressBook from 'phosphor-svelte/lib/AddressBook'
import Buildings from 'phosphor-svelte/lib/Buildings'
import Handshake from 'phosphor-svelte/lib/Handshake'
import NotePencil from 'phosphor-svelte/lib/NotePencil'
import Plus from 'phosphor-svelte/lib/Plus'

import type { PageProps } from './$types'

import { getCrm } from '#lib/crm/context.ts'
import { day, initials, money } from '#lib/crm/format.ts'
import { NOTE_MAX } from '#lib/crm/schema.ts'
import { ACCOUNT_PAGE, ACCOUNT_PANEL } from '#lib/crm/surface-info.ts'
import PageHead from '#lib/crm/ui/PageHead.svelte'
import StageChip from '#lib/crm/ui/StageChip.svelte'
import SurfaceFrame from '#lib/crm/ui/SurfaceFrame.svelte'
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
  icon={Buildings}
  sub="{account.industry} · {account.city} · Owner: {account.ownerName}"
/>

<div class="layout">
  <div class="main">
    <SurfaceFrame surfaceKey={ACCOUNT_PAGE.key}>
      <FeatureSlot session={rough} surfaceKey={ACCOUNT_PAGE.key} promptList={ACCOUNT_PAGE.promptList} />
    </SurfaceFrame>
    <section class="card">
      <h2><Handshake size="20" weight="duotone" aria-hidden="true" /> Open deals <span class="total">{money(openValue)}</span></h2>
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
      <h2><AddressBook size="20" weight="duotone" aria-hidden="true" /> Contacts</h2>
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
      <h2><NotePencil size="20" weight="duotone" aria-hidden="true" /> Notes</h2>
      <form onsubmit={addNote}>
        <label class="sr" for="note">Add a note</label>
        <textarea id="note" rows="3" bind:value={body} maxlength={NOTE_MAX} required placeholder="Add a note"></textarea>
        <div class="form-row">
          {#if problem}<span class="problem" role="alert">{problem}</span>{/if}
          <button type="submit" disabled={saving}><Plus size="16" weight="bold" aria-hidden="true" /> {saving ? 'Saving...' : 'Add note'}</button>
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
    <SurfaceFrame surfaceKey={ACCOUNT_PANEL.key}>
      <FeatureSlot
        session={rough}
        surfaceKey={ACCOUNT_PANEL.key}
        title="Panel"
        promptList={ACCOUNT_PANEL.promptList}
      />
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
}

@media (min-width: 1100px) {
  .layout {
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: var(--space-5);
    align-items: start;
  }
}

.main {
  display: grid;
  gap: var(--space-4);
  min-width: 0;
}

.card {
  padding: var(--space-5);
  border: 1px solid var(--line);
  border-radius: var(--radius-panel);
  background: var(--surface);
}

h2 {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0 0 var(--space-4);
  font-size: var(--text-section);
}

h2 :global(svg) {
  flex: none;
  color: var(--accent);
}

.total {
  margin-left: auto;
  color: var(--ink);
  font-size: var(--text-body);
  font-weight: 700;
}

ul {
  display: grid;
  margin: 0;
  padding: 0;
}

.rows li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-3);
  padding: var(--space-3) 0;
  border-top: 1px solid var(--line);
}

.rows li:first-child {
  padding-top: 0;
  border-top: 0;
}

.rows li:last-child {
  padding-bottom: 0;
}

.rows strong {
  font-weight: 600;
}

.grow {
  display: grid;
  flex: 1 1 200px;
  min-width: 0;
}

.contact {
  display: grid;
  flex-basis: 100%;
  padding-left: 44px;
}

@media (min-width: 600px) {
  .contact {
    flex-basis: auto;
    padding-left: 0;
    text-align: right;
  }
}

.avatar {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 0.75rem;
  font-weight: 600;
}

small,
.muted {
  color: var(--muted);
  font-size: var(--text-meta);
  overflow-wrap: anywhere;
}

form {
  display: grid;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

textarea {
  width: 100%;
  min-height: 0;
  padding: var(--space-2) 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--ink);
  font: inherit;
  resize: vertical;
}

textarea:hover {
  border-color: var(--muted);
}

textarea::placeholder {
  color: var(--muted);
}

.form-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
}

.problem {
  color: var(--bad);
  font-size: var(--text-ui);
}

button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 38px;
  padding: 6px 16px;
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
  filter: brightness(0.88);
}

button:disabled {
  opacity: 0.6;
  cursor: default;
}

.notes li {
  display: grid;
  gap: 2px;
  padding: var(--space-3) 0 0;
  margin-top: var(--space-3);
  border-top: 1px solid var(--line);
}

.notes li:first-child {
  margin-top: 0;
}

.notes p {
  max-width: 72ch;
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

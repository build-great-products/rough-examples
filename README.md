# Rough examples

Example apps that show how to add Rough to a SaaS product. Each is a small version of a familiar kind of app, with its own small API and Rough Features built in. Nothing is built yet: this README is the plan. The apps will run at examples.rough.app, and the Rough docs will link to them.

The focus is what is specific to Rough: which capabilities to give Features, how to show Features in your UI, and how to use the metadata Rough gives you (screenshots, owners). Not languages or frameworks: an agent can translate code between those easily. What it needs is good examples of the design choices. Agents are a main reader, so each app will keep its capability choices and the reasons for them in one place an agent can read.

## Why capabilities matter

A Rough Feature can only do what the capabilities on its Surface let it do. A good set is what makes Features useful and safe. The examples follow these rules, all from the Rough docs:

- One capability per thing a user wants to know or do. Inputs are choices a user makes, like a status filter. Never a generic `callApiEndpoint({ path, method, body })`.
- Reads are `Query` (a snapshot) or `Subscription` (a value that stays current, and is sent as soon as a Feature subscribes). Writes are `Mutation`, kept separate from reads.
- Start with reads. Add a few writes when it's clear which actions your users need.
- Return only the fields a Feature needs and the user may see.
- Your backend checks permission on every call, reads included. A Surface's capability list is not an authorization check, and neither is a Zod schema.
- Each capability has an `outputSample` of made-up records with enough variety to design against, like an assigned and an unassigned ticket. Builder previews and Feature screenshots use these samples, not live data.
- Keep capability ids and result shapes stable once Features use them. Add new capabilities rather than changing old ones.

## The three apps

Each app models a popular kind of SaaS app: the reads that fit what its users ask, a few safe writes, and what is left out on purpose.

### CRM

Accounts, contacts, and deals moving through pipeline stages. Users ask what's in their pipeline, what closes this month, what's stuck in a stage, and what's happening with an account.

- Reads: `listDeals({ stage, ownerId, closingBefore })` with account name, amount, stage, owner name and expected close date. `getAccount({ accountId })` with its contacts and open deals.
- Subscriptions: `watchPipelineTotals`, count and value per stage, for a dashboard widget. `watchCurrentAccount`, the account the user has open, for a panel on the account page.
- Writes: `moveDealStage({ dealId, stage })` and `addNote({ accountId, body })`.
- Left out: deleting or merging accounts and contacts, bulk import, editing deal amounts. These are hard to undo or change reported numbers, and a Feature doesn't need them to be useful. Contacts come back without personal details a report doesn't need.
- Teaches: filters as inputs, one read that joins the records a page needs, and a current-record Subscription for a record page.

### Helpdesk

Tickets, customers, replies and SLAs. Users ask what's in their queue, which tickets are about to breach their SLA, what a customer has asked before, and how busy the team is.

- Reads: `listTickets({ status, priority, assigneeId })`, where each ticket carries `slaDueAt` and `slaState` (`ok`, `at_risk`, `breached`). `getTicketThread({ ticketId })` for the replies. `listCustomerTickets({ customerId })`.
- The server works out SLA state, so every Feature agrees on what "breached" means instead of each one doing its own date maths.
- Subscriptions: `watchQueueCounts`, open and at-risk counts. `watchCurrentTicket`, for a panel on the ticket page.
- Writes: `assignTicket({ ticketId, agentId })`, `setPriority({ ticketId, priority })` and `addInternalNote({ ticketId, body })`. The backend checks this user may assign this ticket to this agent. Two valid ids aren't proof of permission.
- Left out: sending a reply to the customer, closing tickets in bulk, editing SLA policies, deleting tickets. A reply reaches a customer and can't be taken back, so a person sends it from the app's own UI. Internal notes only reach the team.
- Teaches: computed fields on the server, writes that are safe because they stay internal, and where to draw the line on customer-facing actions.

### Project tracker

Projects, tasks, assignees and due dates. Users ask what's overdue, who has too much on, how a project is going, and what's due for them this week.

- Reads: `listProjects` with task counts by status. `listTasks({ projectId, assigneeId, status, dueBefore })`. `listPeople` for assignee names and pickers.
- Subscriptions: `watchMyTasks`, the signed-in user's open tasks. `watchCurrentProject`, for a panel on the project page.
- Writes: `completeTask({ taskId })`, `reassignTask({ taskId, assigneeId })` and `setDueDate({ taskId, dueDate })`.
- Left out: deleting projects or tasks, changing who is a member of a project, moving tasks between projects in bulk. These change access or lose work.
- Teaches: a small set of writes that covers most workflows users build (triage, rebalancing work, rescheduling), and a "mine" Subscription for personal views.

## UI patterns

Each app will show the same patterns, built once and shared.

- **Feature gallery.** A page listing the published Features on a Surface, from `subscribeToRoughFeatures()`. Each card uses `screenshot.thumbUrl` (640×480) and opens the full `screenshot.url` (1280×960). `screenshot` is `undefined` until Rough captures it after publishing, or if capture fails, so the card needs a placeholder. Screenshots show the Feature with sample data, not the user's data. The card shows `owner.name`, which can be `undefined` for a while, and uses `owner.externalUserId` to tell the user's own Features from their teammates'.
- **Panel on a record page.** A Surface on the account, ticket or project page, where Features get the open record from a current-record Subscription. The Feature is shown with `mountRoughFeature()`.
- **Dashboard widget.** A small slot on the dashboard with its own Surface key and a short capability list, so full-page reports don't end up in a space meant for a number or a short list.
- **Empty states.** When a Surface has no Features yet, show what your users could build, using the Surface's `promptList` suggested prompts, and a button to start. The first list from `subscribeToRoughFeatures()` can be empty while Rough is still loading, and there is no ready signal, so the empty state shouldn't say "nothing here" too early.
- **Where the Builder opens.** A "Build a Feature" button calls `createRoughFeature()` then `openRoughBuilder()` for the full-screen Builder. An edit control on a mounted Feature reopens the same Feature. One example also shows `mountRoughBuilder()` in a side pane inside the app's own layout. It needs a container with a set height, and uses a compact layout at 700px wide or less.

## Repo layout (planned)

This is the plan, and it will change as the apps get built.

```
src/
  routes/
    crm/                 pages and API routes for the CRM
    helpdesk/            pages and API routes for the helpdesk
    projects/            pages and API routes for the project tracker
    api/rough-token/     signs the Rough identity token
  lib/
    crm/                 data model, capabilities, Surfaces, CAPABILITIES.md
    helpdesk/
    projects/
    server/
      crm/               in-memory data and the small API
      helpdesk/
      projects/
      rough/             token signing
    patterns/            shared UI: gallery, record panel, widget, empty state, Builder pane
    rough/               starting the Rough client in the browser
```

Each app's `CAPABILITIES.md` lists its capabilities and why each one exists or was left out. That's the file to point an agent at.

Each app's API is small and lives in the same app, so the capability code calls a real endpoint the way it would in your product.

## Running at examples.rough.app

This is a proposal.

- Stack: the same as our demo apps. SvelteKit on a Cloudflare Worker, pnpm, TypeScript, Zod 4 and `@roughapp/feature` (the current 0.9.8 release).
- No sign-in and no database. Every visitor is the same example user in one shared account, so everyone sees the same published Features.
- Data lives in the Worker's memory, seeded with made-up records. It goes back to the seed on each deploy or when the Worker idles, and each collection is capped, since anyone can change it.
- The server signs a short-lived Rough identity token (RS256, 5 minutes) with a signing key it keeps secret. The browser fetches it from `/api/rough-token`, and the SDK exchanges it for a Rough session.
- Unlike the demo apps, this site is public, and meant to be found and linked from the docs.
- Open question: whether visitors can build new Features, which costs Rough credit, or only see and use the published ones.

Running it locally will be documented once there's code.

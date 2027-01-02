# Rough examples

Example apps that show how to add Rough to a SaaS product. Each is a small version of a familiar kind of app, with its own small API and Rough Features built in. The CRM and the HR app are built and live at https://examples.rough.app. The helpdesk and the project tracker aren't built yet, so for those two this README is still the plan. The apps will run at examples.rough.app, and the Rough docs will link to them.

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

## The four apps

Each app models a popular kind of SaaS app: the reads that fit what its users ask, a few safe writes, and what is left out on purpose.

### CRM

A small CRM for an invented company, Quillfeather, which sells booking software to small businesses. It has 12 accounts, 20 deals, contacts, notes and five users: three sales reps, a sales manager and a viewer from finance.

- Reads: `listDeals` (filter by stage, owner and close date), `listAccounts` (filter by owner and industry) and `getAccount` (one account with its contacts, open deals and five newest notes). `listAccounts` wasn't in the original plan. Without it a Feature could only find accounts through their deals, and "accounts that have gone quiet" or "accounts with no open deals" are common things to ask for.
- Subscriptions: `watchPipelineTotals` (count and value per stage, updated when anyone changes a deal) and `watchCurrentAccount` (the account the user has open, or null).
- Writes: `moveDealStage` and `addNote`. Only a deal's owner or a sales manager can move it, and viewers can't add notes. The server checks both on every call.
- Navigation: `openAccount` takes the user to an account's page. A Feature runs in a sandboxed iframe and can't navigate the app's tab, so it asks the app, and the app goes there with its own router. The app reads the account first, so an id the user can't see is refused. It changes no data.
- Surfaces: six, each with its own key and its own short list of capabilities.
  - an account panel (`crm-account-panel`) that gets the current account and the two writes
  - an account page (`crm-account-page`) that gets the current account, `getAccount`, the deal list and `addNote`
  - a dashboard widget (`crm-dashboard-widget`) that gets the pipeline totals and the deal list, read only
  - an Accounts page (`crm-accounts`) that gets the account reads, the deal list and `openAccount`, with no writes
  - a Deals page (`crm-deals`) that gets the deal list, the pipeline totals, `moveDealStage` and `openAccount`
  - a full Reports page (`crm-reports`) that gets all the reads, the pipeline Subscription, both writes and `openAccount`
- Left out: deleting or merging accounts and contacts, bulk import, editing deal amounts, creating deals, changing a deal's owner, and emailing a contact. They are hard to undo, change reported numbers, or reach a customer. Contact email and phone are left out of the data too.
- Teaches:
  - giving each Surface its own short list of capabilities
  - letting a Feature say "me" when it means the signed-in user
  - working out fields like `daysInStage` and `canEdit` on the server
  - telling a panel Feature which record it is on
  - checking permission on the server for every call
  - writing samples that never look like live data
  - showing Features in a gallery with their screenshots and owners

The full reasoning for each choice is in `src/lib/crm/CAPABILITIES.md`.

### HR

The HR app shows a pattern the CRM doesn't have: Features that check a form as the user fills it in. The leave request form and the timesheet form are the app's own: the app draws them, keeps their state and sends them. Beside each form is a Surface. Its Features get the draft through a Subscription and show checks or warnings as the user types, like a balance going below zero, teammates already away on the same dates, too little rest between shifts, or overtime. Features can read the draft but can't change or send it.

The company is Brambleway, an invented company that runs three cafe kitchens: Harbour Street, Millbrook and Quarry Lane. It has 16 people in three roles: staff, managers (each looks after one site's team) and HR (looks after everyone). Leave is annual, personal or unpaid, and casual staff get no paid leave. Every visitor is signed in as Noa Fairbairn, the head chef who manages Harbour Street. The data goes back to the seed on each deploy, when the Worker idles, and at the start of each day. We picked HR because many teams adding Rough make HR software (leave, timesheets, rostering, people records), so this app looks like the products they make.

- Reads: `listLeaveRequests({ status, employeeId, from, to })` returns the requests the user may see, each with `balanceAfter`, `teammatesAway` and `canDecide`. Its `employeeId` takes "me". `listWhoIsAway({ from, to, siteId })` returns who is away and when, never why.
- Subscriptions:
  - `watchDraftLeaveRequest`: the leave form so far, with working days, days of notice, the balance now, pending and after, and teammates away.
  - `watchDraftShift`: the shift so far, with paid hours, late hours, rest since the last shift, hours this week, and the pay rules.
  - `watchCurrentEmployee`: the person whose profile is open, or null.
  - The draft Subscriptions send more than the form. The server adds what only it knows, so every Feature gets the same numbers.
  - The pay rules come with the draft as data, so a Feature checks against the same numbers the app uses: a break after 5 hours, 10 hours' rest between shifts, a 12-hour longest shift, 38 ordinary hours a week, and a late rate from 22:00.
  - The draft is always the signed-in user's own: there is no employee input.
- Writes: `approveLeave({ requestId })` and `declineLeave({ requestId, reason })`. Only the person's manager or HR may decide, never the person themselves. Paid leave needs enough balance. Without it the server refuses: "Kit Abernathy has 2 days of annual leave left, and this request needs 5." A decline needs a reason, which the person sees.
- Navigation: `openEmployee({ employeeId })` takes the user to a person's profile, like the CRM's `openAccount`.
- Privacy and permissions: the server checks all of these on every call.
  - Everyone may see who is away and when, but not why: there is no leave type.
  - A person's requests, balances and hours may be seen by the person, their manager and HR.
  - A request the user may not see answers the same as one that doesn't exist, so ids can't be probed.
  - On a profile the user doesn't look after, balances and hours come back null and upcoming leave has no type. The shape is the same, and the server decides what is filled in.
- Surfaces: five, each with its own key and its own short list of capabilities.
  - leave request checks (`hr-leave-checks`), beside the leave form, that get `watchDraftLeaveRequest` and `listWhoIsAway`
  - timesheet checks (`hr-shift-checks`), beside the shift form, that get `watchDraftShift` only
  - a dashboard widget (`hr-dashboard-widget`), the home page tiles, that gets `listWhoIsAway` and `listLeaveRequests`, read only
  - an Approvals page (`hr-approvals`) that gets `listLeaveRequests`, `listWhoIsAway`, `approveLeave`, `declineLeave` and `openEmployee`
  - a profile panel (`hr-employee-panel`), beside a person's profile, that gets `watchCurrentEmployee` and `listWhoIsAway`
- Left out: submitting or editing a leave request or a shift, changing balances or entitlements, editing a person's details, pay or role, approving timesheets and pay runs, and deleting requests or shifts. They change money, change someone's record, or act for a person who didn't ask. The form is the app's, so a person sends it. Pay rates, email and phone are left out of the data too, and so is the kind of leave for people the user doesn't look after.
- Samples: both draft samples break the rules on purpose. The leave request is 3 days short, with short notice and two teammates away. The shift is too long, with too short a break, too little rest and overtime. A check Feature designed against a draft where everything is fine only knows how to say "fine". The sample names (Ada Brook, Jules Park, the Dock Road site) are not the seed's.
- Teaches:
  - checking the app's own form with Features that can read the draft but can't change or send it
  - adding what only the server knows to the draft, so every Feature gets the same numbers
  - sending rules with the draft as data
  - showing who is away without showing why
  - answering the same for a record the user may not see as for one that doesn't exist
  - keeping one result shape and letting the server decide what is filled in
  - writing draft samples that break the rules
  - mixing Features with the app's own UI: the forms, the People directory and the profile details are the app's own, and the outlines show which parts are Features. That's how most products will start.

The full reasoning for each choice is in `src/lib/hr/CAPABILITIES.md`.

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

- **Feature gallery.** A page listing the published Features on a Surface, from `subscribeToRoughFeatures()`. Each card uses `screenshot.thumbUrl` (640×480) and opens the Feature on its own page, where a strip of the other Features lets you switch between them. `screenshot` is `undefined` until Rough captures it after publishing, or if capture fails, so the card needs a placeholder. Screenshots show the Feature with sample data, not the user's data. The card shows `owner.name`, which can be `undefined` for a while, and uses `owner.externalUserId` to tell the user's own Features from their teammates'.
- **Panel on a record page.** A Surface on the account, ticket or project page, where Features get the open record from a current-record Subscription. The Feature is shown with `mountRoughFeature()`.
- **Dashboard widget.** A small slot on the dashboard with its own Surface key and a short capability list, so full-page reports don't end up in a space meant for a number or a short list.
- **Empty states.** When a Surface has no Features yet, show what your users could build, using the Surface's `promptList` suggested prompts, and a button to start. The first list from `subscribeToRoughFeatures()` can be empty while Rough is still loading, and there is no ready signal, so the empty state shouldn't say "nothing here" too early.
- **Where the Builder opens.** A "Build a Feature" button calls `createRoughFeature()` then `openRoughBuilder()` for the full-screen Builder. An edit control on a mounted Feature reopens the same Feature. One example also shows `mountRoughBuilder()` in a side pane inside the app's own layout. It needs a container with a set height, and uses a compact layout at 700px wide or less.

## Repo layout (planned)

This is the plan, and it will change as the apps get built.

```
src/
  routes/
    crm/                 pages, and the API routes under crm/api/
    hr/                  pages, and the API routes under hr/api/
    helpdesk/            (planned)
    projects/            (planned)
    api/rough-token/[app]/  signs the Rough identity token
  lib/
    crm/                 schema.ts, capabilities.ts, surface-info.ts, surfaces.ts,
                         client.ts, CAPABILITIES.md
    hr/                  the same files for the HR app, and ui/
    helpdesk/            (planned)
    projects/            (planned)
    server/
      crm/               seed.ts, state.ts (in-memory data), api.ts (the API
                         and its permission checks), http.ts, load.ts
      hr/                the same files for the HR app
      rough/             token.ts (signing), identity.ts (who the visitor is)
    patterns/            shared UI: FeatureGallery, FeatureSlot (record panel,
                         widget), FeatureFrame and SurfaceFrame (the outlines),
                         EmptyState, BuildButton, PageHead, ExampleBar
    rough/               session.svelte.ts: one Rough client for all of an
                         app's Surfaces
```

Each app's `CAPABILITIES.md` lists its capabilities and why each one exists or was left out. That's the file to point an agent at.

Each app's API is small and lives in the same app, so the capability code calls a real endpoint the way it would in your product.

## Running at examples.rough.app

- Stack: the same as our demo apps. SvelteKit on a Cloudflare Worker, pnpm, TypeScript, Zod 4 and `@roughapp/feature` (the current 0.9.8 release).
- No sign-in and no database. Every visitor is the same example user in one shared account, so everyone sees the same published Features.
- Data lives in the Worker's memory, seeded with made-up records. It goes back to the seed on each deploy or when the Worker idles, and each collection is capped, since anyone can change it.
- The server signs a short-lived Rough identity token (RS256, 5 minutes) with a signing key it keeps secret. The browser fetches it from `/api/rough-token/crm`, and the SDK exchanges it for a Rough session.
- Unlike the demo apps, this site is public, and meant to be found and linked from the docs.
- Visitors can build new Features, but only with one cheap model, GPT Luna.

### Running it locally

You need pnpm and just. Run `pnpm install`, then copy `.dev.vars.example` to `.dev.vars` and fill in the Rough values. Without them the pages still work, but the Surfaces will tell you Rough isn't set up. Start it with `just dev`, and run `just check` before you push.

```bash
pnpm install
cp .dev.vars.example .dev.vars
just dev      # http://localhost:5173
just check    # lint, typecheck, test, build
just deploy   # by hand; needs ~/.config/cloudflare.env
```

### Deploys

Every push to main deploys to examples.rough.app through Cloudflare Workers Builds: Cloudflare runs `pnpm run build`, then `pnpm run deploy:remote` (wrangler deploy), with Node 26 and the pnpm version from `package.json`. Build status shows on each commit in GitHub and under the Worker's Builds tab in Cloudflare. `scripts/connect-builds.sh` set this up and is safe to re-run. It needs `CLOUDFLARE_BUILDS_API_TOKEN` (a user API token with Workers Builds Configuration: Edit and Workers Scripts: Read) in `~/.config/cloudflare.env`. The signing key stays a Worker secret, so the build needs no secrets. `just deploy` still deploys by hand.

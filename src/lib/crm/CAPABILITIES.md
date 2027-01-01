# CRM capabilities

This file explains the capabilities the CRM example gives to Rough Features, and why each one looks the way it does. It's written for an agent that will copy this design into another app, and for a developer reading along. The code will translate to any framework. What matters is the choices and the reasons, so that's what is here.

Where things live:

- `src/lib/crm/capabilities.ts`: the eight capabilities
- `src/lib/crm/schema.ts`: the shapes and inputs
- `src/lib/crm/surfaces.ts` and `surface-info.ts`: the six Surfaces
- `src/lib/server/crm/api.ts`: the API and the permission checks

## What the CRM models

Quillfeather is an invented company that sells booking software to small businesses. Its CRM has 12 accounts, 20 deals, contacts and notes. All the companies and people are made up.

There are five users in three roles:

- Maya Okafor, Theo Lindqvist and Sam Whitlock are sales reps.
- Priya Raman is the sales manager.
- Jo Bennett is a viewer, from finance.

A deal moves through four open stages (lead, qualified, proposal, negotiation) and ends as won or lost.

These are the questions people in a CRM like this ask all day:

- Which of my deals are closing soon?
- Which deals have been stuck in a stage for too long?
- How much is in each stage of the pipeline?
- Which accounts have gone quiet, or have no open deals?
- What is going on with the account I have open right now?

The capabilities start from those questions. If a capability doesn't help answer one of them, or act on the answer, it isn't here.

Underneath is a small API with the shape a real CRM's REST API would have:

- `GET /crm/api/deals?stage=&ownerId=&closingBefore=`
- `GET /crm/api/accounts?ownerId=&industry=`
- `GET /crm/api/accounts/:id`
- `POST /crm/api/accounts/:id/notes`
- `GET /crm/api/pipeline?ownerId=`
- `POST /crm/api/deals/:id/stage`
- `GET /crm/api/version`, which the pages poll every 10 seconds to pick up other visitors' changes

The app's own pages and the capabilities call the same API functions. So there is one set of rules, and a Feature goes through the same checks as the app's own pages.

## The capabilities

There are eight: three Queries, two Subscriptions and three Mutations. A Query reads a snapshot. A Subscription is a value that stays current, and is sent as soon as a Feature subscribes. A Mutation does something. Two of them write data, and the third, `openAccount`, takes the user to another page and changes no data. Each one has an id, a description, Zod input and output schemas, and an outputSample.

**1. `listDeals({ stage, ownerId, closingBefore })`, a Query**

Returns each deal's id, name, account id and name, amount in US dollars, stage, owner id and name, expected close date, `daysInStage` and `canEdit`. Soonest close first.

- `ownerId` takes `"me"` for the signed-in user. A "my deals" Feature is the most common thing to build, and it shouldn't need to know who is signed in.
- `daysInStage` is worked out on the server. If each Feature did its own date maths, each one would have its own idea of what "stuck" means. This way they all agree.
- `canEdit` says if this user may move the deal. A Feature can use it to hide a button that would be refused. It's a hint for the UI. The server still checks.
- The sort is soonest close first because that's the order most of these questions want, so a Feature doesn't have to sort.

**2. `listAccounts({ ownerId, industry })`, a Query**

Returns each account's name, industry, city, owner, the count and value of its open deals, and when the last note was added (null if there are none).

This one wasn't in the original plan. Without it a Feature could only find accounts through their deals, and "accounts that have gone quiet" or "accounts with no open deals" are common asks. An account with no deals would never show up at all. The open deal count and the last note date are there so those two questions can be answered from one call.

**3. `getAccount({ accountId })`, a Query**

Returns the account, its contacts, its open deals and its five newest notes.

- It's one read that joins everything an account page needs. A Feature shouldn't have to make four calls and stitch them together.
- Contacts come back with name and title only. The app's own account page shows their email and phone, but the capability drops them, because a report doesn't need them.
- Five notes is enough to show recent activity. It isn't meant to be the full history.

**4. `watchPipelineTotals({ ownerId })`, a Subscription**

Returns the count and value for each stage, in pipeline order. It updates when anyone changes a deal.

This is for dashboard widgets. A widget that shows a number should stay right without the user refreshing, so it's a Subscription and not a Query. The totals are added up on the server, so every widget shows the same number. They come back in pipeline order so a Feature can draw them as they are.

**5. `watchCurrentAccount`, a Subscription**

No inputs. Returns the account the user has open, in the same shape as `getAccount`, or null when none is open.

This is how a panel Feature knows what record it is on. The account page sets which account is open, and the Feature subscribes. The Feature never reads the URL, which it couldn't rely on anyway from inside a sandboxed iframe. Using the same shape as `getAccount` means there is only one account shape to learn.

**6. `moveDealStage({ dealId, stage })`, a Mutation**

Returns the updated deal.

- Only the deal's owner or a sales manager may move it. Viewers can't.
- When Maya's Feature tries to move Theo's deal, the server refuses with "Only Theo Lindqvist (the owner) or a sales manager can move this deal." The message says who can, so the Feature can show it to the user as it is.
- Returning the updated deal means the Feature can update what it shows without reading the list again.

**7. `addNote({ accountId, body })`, a Mutation**

The body is 1 to 1000 characters. The note is added as the signed-in user. There is no author input, so a Feature can't write a note as somebody else.

- Viewers can't add notes.
- Notes are internal. Customers never see them, which is part of why this write is safe to give a Feature.
- In this demo notes are capped at 20 per account and 200 in all, because anyone on the internet can add them. That's a rule for a public demo, not for a CRM.

**8. `openAccount({ accountId })`, a Mutation**

Takes the user to that account's page in the CRM. Returns the account's id and name.

- A Feature runs in a sandboxed iframe. The sandbox doesn't let it navigate the app's tab, not even after a click, and the Rough SDK has no navigation call. So the Feature asks the app, and the app goes there with its own router (SvelteKit's `goto()`).
- Before it moves, the app reads the account through the same API as everything else. So an id the user can't see is refused.
- It changes no data. It's a Mutation because it does something, rather than reading something.

## The six Surfaces

A Surface is a place in the app where Features go. Each one has its own key and its own list of capabilities. The list is the main design choice: a Surface gets what fits the space, and nothing more. Every page in the CRM is made of Rough Features, so there is a Surface for each place they go.

**Account panel (`crm-account-panel`)**

- Where: beside the account on the account page, about 360px wide.
- Capabilities: `watchCurrentAccount`, `moveDealStage`, `addNote`.
- Why: the panel is about one record. So it gets the current record and the two writes, and it doesn't get the lists.

**Account page (`crm-account-page`)**

- Where: the main body of the account page, next to the panel.
- Capabilities: `watchCurrentAccount`, `getAccount`, `listDeals`, `addNote`.
- Why: it shows the whole account (details, contacts, deals, notes) and lets you add a note. The panel stays its own Surface and isn't folded into this one. The panel is a narrow side slot for small extras, and it already has a Feature on it. The main body is the full record.

**Dashboard widget (`crm-dashboard-widget`)**

- Where: small tiles on the dashboard. The whole dashboard is this Surface.
- Capabilities: `watchPipelineTotals`, `listDeals`.
- Why: it's read only, and the list is short on purpose. Full-page reports shouldn't end up in a space meant for a number or a short list.

**Accounts (`crm-accounts`)**

- Where: the Accounts page, full width.
- Capabilities: `listAccounts`, `getAccount`, `listDeals`, `openAccount`.
- Why: it's the list of accounts, so it gets the account reads and the deals. It gets `openAccount` so a row can take you to that account's page. It gets no writes.

**Deals (`crm-deals`)**

- Where: the Deals page, full width. For example, a board with a column per stage.
- Capabilities: `listDeals`, `watchPipelineTotals`, `moveDealStage`, `openAccount`.
- Why: moving a deal to another stage is the main thing people do there. So it gets that write and nothing else. It doesn't get notes.

**Reports (`crm-reports`)**

- Where: a full page for each Feature, reached from the gallery on the Reports page.
- Capabilities: `listDeals`, `listAccounts`, `getAccount`, `watchPipelineTotals`, `moveDealStage`, `addNote`, `openAccount`.
- Why: a full page has the room, so it gets all the reads, the pipeline Subscription, both writes and `openAccount`. It doesn't get `watchCurrentAccount`, because no account is open on that page.

Each Surface also has a promptList of three suggested prompts. The Builder shows them as buttons, and the app's own empty states show the same ideas.

## How permissions are checked

The checks are on the server, in `src/lib/server/crm/api.ts`. Every call runs as the signed-in user and checks permission first. That includes the reads.

A Feature is code that was written from somebody's prompt. So assume it will call any capability it has, with any ids it can find. The list of capabilities on a Surface decides what a Feature can try. The server decides what is allowed.

There are two refusal rules:

- Moving a deal: only the deal's owner or a sales manager can do it.
- Adding a note: viewers can't.

Two valid ids are not proof of permission. `moveDealStage` with a real deal id and a real stage is still refused if the user doesn't own the deal and isn't a manager.

`canEdit` on each deal tells a Feature the answer ahead of time, so it can hide the button. It doesn't replace the check.

In the live demo there is no sign-in. Every visitor is Maya, a sales rep, in one shared account. So you can see a refusal by building a Feature that tries to move one of Theo's deals.

## The samples

Each capability has an outputSample of made-up records. The Builder previews and the Feature screenshots use the sample, never live data. So the sample is what a Feature gets designed against, and it needs the awkward cases in it:

- every open stage, plus won and lost
- a deal the user can't move (`canEdit` false)
- a deal that has been stuck for 34 days
- an account with no notes (`lastActivityAt` null)
- an account with no open deals
- two deals that close within 30 days, with dates worked out from today's date when the page loads, so a "closing soon" Feature never previews empty

If the sample only has tidy records, the Feature will only handle tidy records.

The names in the samples are different from the names in the seed data (Alder Street Dance, Moss Lane Barbers, Brightwater Pools). That way a screenshot never looks like live data.

## What's left out, and why

Capabilities that are left out on purpose:

- deleting or merging accounts and contacts
- bulk import
- editing deal amounts
- creating deals
- changing a deal's owner
- sending email to a contact

Each of these is hard to undo, changes reported numbers, or reaches a customer. And a Feature doesn't need any of them to be useful.

Fields that are left out: contact email and phone. The app's own pages show them. Features don't get them.

The two writes that are in, moving a stage and adding an internal note, are easy to undo and never reach a customer.

## Keep ids and shapes stable

Once people have built Features, those Features are code written against these ids and these output shapes. That code lives in Rough, not in this repo. So if you rename a capability or remove a field, you break Features you can't see.

The rule:

- Don't rename a capability id.
- Don't remove a field, rename it or change what it means.
- If you need more, add a new field or a new capability.
- When the shape grows, update the outputSample to match, because that's what the next Feature is designed against.

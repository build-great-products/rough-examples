# HR capabilities

This file explains the capabilities the HR example gives to Rough Features, and why each one looks the way it does. It's written for an agent that will copy this design into another app, and for a developer reading along. The code will translate to any framework. What matters is the choices and the reasons, so that's what is here.

Where things live:

- `src/lib/hr/capabilities.ts`: the eight capabilities
- `src/lib/hr/schema.ts`: the shapes and inputs
- `src/lib/hr/surfaces.ts` and `surface-info.ts`: the five Surfaces
- `src/lib/server/hr/api.ts`: the API and the permission checks

## What the HR app models

Brambleway is an invented company that runs three cafe kitchens: Harbour Street, Millbrook and Quarry Lane. Its HR app has 16 people, their leave balances, leave requests and timesheets. All the companies and people are made up.

There are three roles:

- Staff see their own leave, balances and hours.
- A manager looks after one site's team. Noa Fairbairn (Harbour Street), Idris Calloway (Millbrook) and June Okonkwo (Quarry Lane) are managers.
- HR looks after everyone. Petra Lindgren is HR, and the managers report to them.

Leave is annual, personal or unpaid. A request is pending, approved or declined. Casual staff get no paid leave.

These are the questions people in an HR app like this ask all day:

- If I take these days off, how much leave will I have left?
- Who else on my team is away then?
- Does this shift break a pay rule: the break, the rest between shifts, overtime?
- Which requests are waiting for me, and can I approve them?
- Who is away today, or this week?
- What is going on with this person: their leave, their hours?

The capabilities start from those questions. If a capability doesn't help answer one of them, or act on the answer, it isn't here.

Underneath is a small API with the shape a real HR app's REST API would have:

- `GET /hr/api/leave?status=&employeeId=&from=&to=`
- `POST /hr/api/leave`, the app's own leave form
- `GET /hr/api/leave/preview?leaveType=&startDate=&endDate=`
- `POST /hr/api/leave/:id/approve` and `POST /hr/api/leave/:id/decline`
- `GET /hr/api/away?from=&to=&siteId=`
- `GET /hr/api/shifts/preview?date=&startTime=&endTime=&breakMinutes=`
- `POST /hr/api/shifts`, the app's own timesheet form
- `GET /hr/api/people/:id`
- `GET /hr/api/version`, which the pages poll every 10 seconds to pick up other visitors' changes

The app's own pages and the capabilities call the same API functions. So there is one set of rules, and a Feature goes through the same checks as the app's own pages.

## The new pattern: Features that check a form as it is filled in

The CRM's Features show data and make small changes. This app adds a different job: checking a form while the user fills it in, the way a good HR product warns you before you send a leave request that would leave you with minus three days.

The rules for this pattern:

- The form belongs to the app. The app draws it, keeps its state and sends it. Features don't get a capability to submit it, and there is no Mutation that changes the draft.
- The app tells Features what is in the form through a Subscription. On every change the page sets the draft on the client (`client.leaveForm.set(...)`), and the Subscription sends a new value. When the user leaves the page, the page sets it to null.
- The Subscription doesn't just echo the form. It sends the form with what the server works out from it: the working days, the balance before and after, the teammates already away. The server is the only place that knows the balance and everyone else's leave, and this way every Feature gets the same numbers.
- The pay rules are data. `watchDraftShift` sends the rules (break after 5 hours, 10 hours' rest, and so on) next to the shift, so a Feature checks against the same numbers the app uses, and nobody hardcodes them in a prompt.
- The Subscription is for the signed-in user only. There is no employee input, so a Feature can't preview someone else's balance.
- The note stays in the browser. The server doesn't need it to work anything out, so it isn't sent with each preview.

## The capabilities

There are eight: two Queries, three Subscriptions and three Mutations. A Query reads a snapshot. A Subscription is a value that stays current, and is sent as soon as a Feature subscribes. A Mutation does something. Two of them write data, and the third, `openEmployee`, takes the user to another page and changes no data. Each one has an id, a description, Zod input and output schemas, and an outputSample.

**1. `watchDraftLeaveRequest`, a Subscription**

No inputs. Returns the leave request the user is filling in: type, dates and note, with `workingDays`, `noticeDays`, `balance` (`available`, `pending` and `after`) and `teammatesAway`. Null when the form isn't open.

- Dates are null until the user picks them, and `workingDays` is 0 while a date is missing or the end is before the start. A half-filled form is the normal case, so the shape has to allow it.
- `balance.after` takes off the user's other pending requests as well as this one. Two requests that each fit can still add up to too many days.
- `teammatesAway` has names, job titles and dates, not the kind of leave. Why someone is away is private.
- Working days are Monday to Friday. A real product would use each person's roster and public holidays; whatever the rule is, it lives on the server.

**2. `watchDraftShift`, a Subscription**

No inputs. Returns the shift the user is logging: date, start, end and break, with `spanHours`, `paidHours`, `endsNextDay`, `lateHours`, `restHoursBefore`, `weekHoursBefore`, `weekHoursWithThis` and `rules`. Null when the form isn't open.

- A shift that ends before it starts ends the next day, so a 22:00 to 06:00 shift is 8 hours, not minus 16.
- `restHoursBefore` is the time since the end of the user's previous shift. It is negative when the shifts overlap, and null when there is no shift in the week before.
- `rules` is the Brambleway kitchen agreement as numbers: `breakAfterHours`, `minBreakMinutes`, `minRestHours`, `maxShiftHours`, `ordinaryWeekHours` and `lateFrom`. The server works out the hours. The Feature decides how to show a breach: a red line, a checklist, a note.

**3. `listLeaveRequests({ status, employeeId, from, to })`, a Query**

Returns the requests the user may see, newest first: their own, their team's for a manager, everyone's for HR. Each has `workingDays`, `status`, `note`, who decided it and why it was declined, `balanceAfter`, `teammatesAway` (a count) and `canDecide`.

- `employeeId` takes `"me"` for the signed-in user, so a "my leave" Feature doesn't need to know who is signed in.
- `balanceAfter` is what the person would have left if the request were approved. It is null for unpaid leave and for requests already decided.
- `canDecide` says if this user may approve or decline it. It's a hint for the UI. The server still checks.
- Requests the user may not see aren't in the list at all. They aren't listed with the details blanked out.

**4. `listWhoIsAway({ from, to, siteId })`, a Query**

Returns people with approved leave between two dates, at every site or one, soonest first: name, job title, site and dates. Omit the dates for today.

- Anyone may ask. Knowing who is away is part of working somewhere. Knowing why isn't, so there is no leave type.
- The range is capped at 92 days, enough for a quarter's calendar.

**5. `watchCurrentEmployee`, a Subscription**

No inputs. Returns the person whose profile is open, or null: job, site, manager, employment type, start date, `upcomingLeave`, `balances` and `hoursThisWeek`.

- This is how a panel Feature knows which person it is on. The profile page sets it, and the Feature never reads the URL.
- For people the user doesn't look after, `balances` and `hoursThisWeek` are null and `upcomingLeave` has the dates but a null `leaveType`. The shape is the same for everyone, so a Feature works on any profile. The server decides what is filled in.
- Email and phone are on the app's profile page. Features don't get them.

**6. `approveLeave({ requestId })`, a Mutation**

Returns the updated request.

- Only the person's manager or HR may approve. Nobody may approve their own leave.
- Paid leave needs enough balance. When Kit asks for 5 days with 2 left, the server refuses with "Kit Abernathy has 2 days of annual leave left, and this request needs 5." The message says why, so the Feature can show it as it is.
- Approving takes the days off the balance.

**7. `declineLeave({ requestId, reason })`, a Mutation**

The reason is 1 to 300 characters, and the person sees it. The same people may decline as may approve.

- A reason is required. A bare "declined" with nothing to act on is a common complaint about HR tools.
- Declining changes no balance, and the person can ask again.

**8. `openEmployee({ employeeId })`, a Mutation**

Takes the user to that person's profile. Returns their id and name.

- A Feature runs in a sandboxed iframe that can't navigate the app's tab, so it asks the app, and the app goes there with its own router (SvelteKit's `goto()`). It's the same pattern as the CRM's `openAccount`.
- The app reads the person first, through the same API as everything else.

## The five Surfaces

A Surface is a place in the app where Features go. Each one has its own key and its own list of capabilities. The list is the main design choice: a Surface gets what fits the space, and nothing more.

Unlike the CRM, not every page here is made of Features. The forms, the People directory and the profile details are the app's own, and the outlines show which parts are Features. That's how most products will start.

**Leave request checks (`hr-leave-checks`)**

- Where: a column beside the leave form, about 340px wide.
- Capabilities: `watchDraftLeaveRequest`, `listWhoIsAway`.
- Why: it checks the form, so it gets the draft. `listWhoIsAway` lets a Feature look beyond the user's own site or dates, for example "who else is off that week across all three kitchens". No writes.

**Timesheet checks (`hr-shift-checks`)**

- Where: a column beside the shift form, about 340px wide.
- Capabilities: `watchDraftShift`.
- Why: everything a pay rule check needs is in the draft. One capability is enough.

**Dashboard widget (`hr-dashboard-widget`)**

- Where: small tiles on the home page. The whole home page is this Surface.
- Capabilities: `listWhoIsAway`, `listLeaveRequests`.
- Why: read only, and short on purpose. "Who's away this week" and "waiting for me" are the two tiles people ask for first.

**Approvals (`hr-approvals`)**

- Where: the Approvals page, full width.
- Capabilities: `listLeaveRequests`, `listWhoIsAway`, `approveLeave`, `declineLeave`, `openEmployee`.
- Why: deciding requests is the job of that page, so it gets both writes. It gets `listWhoIsAway` so a queue or a calendar can show who else is out, and `openEmployee` so a name can open the profile.

**Profile panel (`hr-employee-panel`)**

- Where: beside the profile details, about 340px wide.
- Capabilities: `watchCurrentEmployee`, `listWhoIsAway`.
- Why: the panel is about one person. It gets that person, and who is away, so a Feature can say "away next week, along with two others from Millbrook". No writes: approvals belong on the Approvals page.

Each Surface also has a promptList of three suggested prompts. The Builder shows them as buttons, and the app's own empty states show the same ideas.

## How permissions are checked

The checks are on the server, in `src/lib/server/hr/api.ts`. Every call runs as the signed-in user and checks permission first. That includes the reads.

Who may see what:

- Everyone may see who is away and when, but not why.
- A person's requests, balances and hours may be seen by the person, their manager and HR.
- Only the person's manager or HR may approve or decline a request, and never the person themselves.

A request the user may not see answers "There is no leave request with that id", the same as one that doesn't exist. So a Feature can't find out about other teams' leave by trying ids. Your own request is different: you can see it, so trying to approve it gets a 403 that says who can.

Two valid ids are not proof of permission. `approveLeave` with a real request id is still refused if the user isn't that person's manager or in HR.

In the live demo there is no sign-in. Every visitor is Noa Fairbairn, the head chef who manages Harbour Street. Noa can approve Tomás's request, is refused on Kit's (not enough balance) and on their own, and can't see Millbrook's requests at all.

## The samples

Each capability has an outputSample of made-up records. The Builder previews and the Feature screenshots use the sample, never live data. So the sample is what a Feature gets designed against, and it needs the awkward cases in it:

- a draft leave request that goes 3 days below zero, with 9 days' notice and two teammates away
- a draft shift that breaks four rules at once: too long, too short a break, too little rest, into overtime
- a pending request whose balance would go negative, one the user can't decide (their own), unpaid leave with no balance, an approved one and a declined one with its reason
- a profile with a pending and an approved leave
- dates worked out from today when the page loads, so "away this week" never previews empty

A check Feature designed against a draft where everything is fine will only know how to say "fine". That is why both draft samples break the rules.

The names in the samples (Ada Brook, Jules Park, the Dock Road site) are different from the names in the seed data. That way a screenshot never looks like live data.

## What's left out, and why

Capabilities that are left out on purpose:

- submitting or editing a leave request or a shift: the form is the app's, so a person sends it
- changing leave balances or entitlements
- editing a person's details, pay or role
- approving timesheets, and anything to do with pay runs
- deleting requests or shifts

Each of these changes money, changes someone's record, or acts for a person who didn't ask. A Feature doesn't need any of them to be useful.

Fields that are left out: pay rates, email and phone, and the kind of leave for people the user doesn't look after.

The two writes that are in, approving and declining leave, are what a manager does on this page every day, and the server checks each one.

## Keep ids and shapes stable

Once people have built Features, those Features are code written against these ids and these output shapes. That code lives in Rough, not in this repo. So if you rename a capability or remove a field, you break Features you can't see.

The rule:

- Don't rename a capability id.
- Don't remove a field, rename it or change what it means.
- If you need more, add a new field or a new capability.
- When the shape grows, update the outputSample to match, because that's what the next Feature is designed against.

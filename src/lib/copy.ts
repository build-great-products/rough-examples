// Explanatory copy, pasted as written.

const HOME_INTRO: string[] = [
  'These are example apps for developers, and their agents, who are adding Rough to a SaaS product. Each one is a small version of a popular kind of SaaS app, with a small API behind it, a set of capabilities designed around that API, and the UI for showing Rough Features inside it. All the code is on GitHub at build-great-products/rough-examples.',
  "The examples are built with SvelteKit, but the framework isn't the point. An agent can translate the code into whatever you use. What it can't guess is the design choices: which capabilities to offer, what they return, what to leave out, and why. So that's what we've written down. The CRM and the HR app are live. A helpdesk and a project tracker are coming.",
]

const HOME_HR_CARD =
  "A small HR app for an invented company called Brambleway, which runs three cafe kitchens, with eight capabilities spread across five Surfaces: checks beside the leave request form and the timesheet form, dashboard widgets, an Approvals page and a panel beside a person's profile. Every visitor is signed in as Noa, a head chef who manages one kitchen's team, so you can build a Feature that checks a form as you fill it in and see what other people have built."

const HOME_CRM_CARD =
  'A small CRM for an invented company called Quillfeather, with seven capabilities spread across three Surfaces: a panel beside an account, dashboard widgets and a reports page. Every visitor is signed in as Maya, a sales rep, so you can build a Feature yourself and see what other people have built.'

const DASHBOARD_NOTE =
  'The widget area on this page is a Rough Surface. It only gets two capabilities, the pipeline totals and the list of deals, both read only, so what people build here stays the size of a number or a short list.'

const DEALS_NOTE =
  "You only get move buttons on your own deals. That comes from canEdit, the same field a Feature gets from listDeals, and the server checks every move anyway, so a Feature that shows the button on someone else's deal will still be refused."

const ACCOUNT_NOTE =
  'The panel beside this account is a Rough Surface. Features in it find out which account you have open from watchCurrentAccount, which this page sets, so a Feature never has to read the URL.'

const REPORTS_NOTE =
  'Every card here is a Feature somebody built on the Reports Surface, shown with the screenshot and owner that Rough gives us. The screenshots are taken with sample data, so a thumbnail never shows real records.'

export {
  ACCOUNT_NOTE,
  DASHBOARD_NOTE,
  DEALS_NOTE,
  HOME_CRM_CARD,
  HOME_HR_CARD,
  HOME_INTRO,
  REPORTS_NOTE,
}

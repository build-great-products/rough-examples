import type { RoughSurface } from '@roughapp/feature'
import {
  defineRoughSurface,
  Mutation,
  Query,
  Subscription,
} from '@roughapp/feature'

import type { HrClient } from './client.ts'
import type { SurfaceKey } from './surface-info.ts'

import { createCapabilities } from './capabilities.ts'
import {
  APPROVALS,
  DASHBOARD_WIDGET,
  EMPLOYEE_PANEL,
  LEAVE_CHECKS,
  SHIFT_CHECKS,
} from './surface-info.ts'

// The HR app's five Surfaces, each with its own capability list. Browser
// only: the layout imports this module after the page loads, never during
// server rendering.
//
// - Leave checks sit beside the leave form. Their Features follow the draft
//   with watchDraftLeaveRequest and can see who is away. No writes: the
//   form, and submitting it, stay the app's.
// - Timesheet checks sit beside the shift form, with watchDraftShift only.
// - The dashboard widget is a small tile: who is away and the requests,
//   read only.
// - Approvals is a full page: the reads, approve, decline, openEmployee.
// - The profile panel sits beside one person, from watchCurrentEmployee.

const createHrSurfaces = (
  client: HrClient,
  openPage: (path: string) => Promise<void>,
): Record<SurfaceKey, RoughSurface> => {
  const specs = createCapabilities(client, openPage)
  const watchDraftLeaveRequest = new Subscription(specs.watchDraftLeaveRequest)
  const watchDraftShift = new Subscription(specs.watchDraftShift)
  const listLeaveRequests = new Query(specs.listLeaveRequests)
  const listWhoIsAway = new Query(specs.listWhoIsAway)
  const watchCurrentEmployee = new Subscription(specs.watchCurrentEmployee)
  const approveLeave = new Mutation(specs.approveLeave)
  const declineLeave = new Mutation(specs.declineLeave)
  const openEmployee = new Mutation(specs.openEmployee)

  return {
    [LEAVE_CHECKS.key]: defineRoughSurface({
      ...LEAVE_CHECKS,
      toolList: [watchDraftLeaveRequest, listWhoIsAway],
    }),
    [SHIFT_CHECKS.key]: defineRoughSurface({
      ...SHIFT_CHECKS,
      toolList: [watchDraftShift],
    }),
    [DASHBOARD_WIDGET.key]: defineRoughSurface({
      ...DASHBOARD_WIDGET,
      toolList: [listWhoIsAway, listLeaveRequests],
    }),
    [APPROVALS.key]: defineRoughSurface({
      ...APPROVALS,
      toolList: [
        listLeaveRequests,
        listWhoIsAway,
        approveLeave,
        declineLeave,
        openEmployee,
      ],
    }),
    [EMPLOYEE_PANEL.key]: defineRoughSurface({
      ...EMPLOYEE_PANEL,
      toolList: [watchCurrentEmployee, listWhoIsAway],
    }),
  }
}

export { createHrSurfaces }

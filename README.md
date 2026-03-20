## ShiftSync - Coastal Eats (Assessment App)

ShiftSync is a multi-location staff scheduling platform for a fictional restaurant group ("Coastal Eats"). It supports `Admin`, `Manager`, and `Staff` roles, shift scheduling (create/assign/publish/unpublish), staff availability rules, swap/drop coverage flows, and manager-facing compliance and fairness analytics.

Key domain model implemented in this codebase:

- 4 locations across 2 time zones
- Staff skills + multi-location certification
- Recurring availability windows plus one-off exceptions
- Scheduling constraints: no double-booking (including across locations), minimum 10-hour rest, skill/location gates, and availability checks
- Role-scoped dashboards (managers see managed locations; staff see only their assignments/actions)


## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## PRD Implementation Status (Checkbox Checklist)

This checklist reflects what is currently implemented in the codebase; see `PRD.md` for the requirements.

### 1. User Management & Roles
- [x] Roles (`Admin`, `Manager`, `Staff`) exist and drive access control
- [x] Staff can hold skills and be certified to multiple locations
- [x] Availability windows: recurring rules + one-off exceptions
- [x] Managers are scoped to locations they manage

### 2. Shift Scheduling
- [x] Create shifts (location, date/time, required skill, headcount)
- [x] Publish/unpublish schedules with a 48h cutoff window for edits/deletes
- [x] Manual assignment with eligibility evaluation
- [x] Constraint enforcement: no double-booking (overlaps across locations)
- [x] Constraint enforcement: minimum 10 hours rest between shifts
- [x] Constraint enforcement: only eligible skills/certifications and availability windows
- [x] Eligibility explanation UI for violations (why a staff member is ineligible)
- [ ] Automated "suggest alternatives" beyond showing eligible staff lists

### 3. Shift Swapping & Coverage
- [x] Data model + manager approval workflow for pending swap/drop requests
- [x] Swap/drop request limit: max 3 pending requests per staff member
- [x] Drop expiry: expires at 24h before shift start if unclaimed
- [x] Original assignment remains until manager approval (assignment is updated on approval)
- [x] Manager approval notifies affected parties via the in-app notification system
- [ ] Automatic cancellation of pending requests when a manager edits a shift (missing)
- [ ] Staff-to-staff swap request + "Staff B must accept" flow (missing in UI)

### 4. Overtime & Labor Law Compliance
- [x] Weekly hours compliance: 35h warning and 40h hard block
- [x] Daily hard block: 12h+ daily hours prevent assignment
- [ ] Daily warning (8h+): violations are evaluated, but only hard-block conditions are enforced; no dedicated warning workflow
- [ ] Consecutive day warnings (6th): violations are evaluated, but there is no dedicated warning UI/workflow
- [ ] Consecutive day override (7th) with documented reason workflow is not implemented

### 5. Schedule Fairness Analytics
- [x] Distribution report: hours per staff member for a selected week
- [x] "Desirable/premium" tagging exists (`isPremium`) and is displayed in the staff marketplace / staff dashboard
- [ ] Premium fairness score (equitable distribution of premium shifts) is not implemented
- [ ] Desired-hours analytics is not implemented (desired hours not persisted/wired into fairness logic)

### 6. Real-Time Features
- [x] "On-Duty Now" dashboard exists (polling-based auto-refresh)
- [ ] WebSocket/SSE push real-time synchronization for schedules/swaps is not implemented
- [ ] Concurrent manager assignment conflict notification (immediate) is not implemented
- [ ] Push-style "updates without refreshing" for affected staff (beyond polling/revalidation)

### 7. Notifications & Communication
- [x] In-app notification center exists with persisted read/unread state
- [x] Notifications are triggered for key events (schedule publish, swap/drop approvals)
- [ ] Notification preferences UI/behavior (in-app only vs in-app+email simulation) is not implemented

### 8. Calendar & Time Handling
- [x] Timezone support exists for local-time display and local-day calculations
- [x] Overnight shifts are supported (time segmentation + availability logic handles overnight windows)
- [x] Recurring availability is timezone-aware and supports DST transitions via `Intl` time zones
- [ ] Location spanning a timezone boundary (splitting compliance day/streak logic across time zones) is not implemented

### 9. Audit Trail
- [ ] Audit logging for schedule changes (`audit_logs` table + write middleware/services) is not fully implemented
- [ ] `/admin/audit` audit viewer/export UI is not implemented


---

## Login + Known Limitations

### Log in (seeded credentials)
Seeded accounts are provided by `shared/constants/test-credentials.ts` (admin + managers + a few staff) and by `data/db/seed.ts` (additional staff scenarios).

1. Open the sign-in page: `/sign-in`
2. Use the credentials below

**Admin**
- `admin@coastaleats.com` / `admin123`

**Managers**
- `mgr.sf@coastaleats.com` / `manager123`
- `mgr.ny@coastaleats.com` / `manager123`

**Staff scenario accounts (for PRD evaluation)**
- `staff.alex@coastaleats.com` / `staff123` (timezone tangle)
- `staff.jordan@coastaleats.com` / `staff123` (simultaneous assignment target)
- `staff.sam@coastaleats.com` / `staff123` (fairness complaint)
- `staff.sofia@coastaleats.com` / `staff123` (overtime trap)

After login, the app routes to `/dashboard` and renders the appropriate dashboard by role (`app/dashboard/page.tsx`).

### Known limitations (current code behavior)
- Real-time sync: “Live” visuals exist, but there is no WebSocket/SSE real-time synchronization implemented (see `conductor/audit-summary.md`).
- Simultaneous manager assignment: assignment availability is checked when you open the assignment UI, but the assignment itself is an update without explicit optimistic locking / conflict detection beyond the pre-check (`features/scheduling/actions/get-staff-eligibility-action.ts`, `data/services/shift-service/shift.service.ts`).
- Audit trail / export UI: `audit_logs` are seeded in `data/db/seed.ts`, but there is no implemented audit log viewer/export page in the app for `/admin/audit` (sidebar includes it, but no matching `app/**/audit/**` route exists).
- Swap cancellation on shift edits: editing/unpublishing a shift does not cancel pending swap requests; swap approval/cancellation is handled separately (`data/services/manager-service/manager.service.ts`, `features/scheduling/actions/swap-actions.ts`).
- Overtime & consecutive-days “override with reason”: daily-hours and consecutive-day violations are evaluated and surfaced in eligibility results, but the assignment block is enforced only for hard-block conditions (notably `DAILY_HOURS_OVER_12`); there is no dedicated “override with documented reason” workflow (`data/services/scheduling-service/shift-eligibility.ts`, `features/scheduling/components/AssignmentHelper.tsx`).
- Desired hours vs availability: there is no persisted “desired hours” field wired into scheduling/fairness logic; current fairness analytics is computed from assigned/published shift hours (`data/services/manager-service/manager.service.ts`). (Seed defines `desiredHoursPerWeek`, but the seed process does not persist it into the DB.)
- Timezone boundary day/streak calculation: daily/consecutive compliance checks derive “day boundaries” from stored timestamps using JS `Date` day boundaries; the app does not explicitly model a location spanning two timezones as separate day segments (`data/services/scheduling-service/shift-eligibility.ts`, `data/services/scheduling-service/timezone.ts`).

### Assumptions for PRD “Intentional Ambiguities”
- De-certification & historical data: no de-certification workflow is implemented in the app UI/services; assumption: historical shifts remain unchanged, and certification changes affect only future eligibility.
- Desired hours vs availability: assumption: desired hours do not affect eligibility decisions in this codebase; availability + certification + rest + hard-block compliance rules drive assignment eligibility.
- Consecutive days (1-hour vs 11-hour): assumption: consecutive-day counting treats any shift occurring on the day as “a day worked” (not duration-weighted).
- Shift edited after swap approval but before it occurs: assumption: the system does not automatically cancel/revalidate approved swaps when a shift is edited; the approved assignment remains unless the swap workflow is explicitly acted upon.
- Location spanning a timezone boundary: assumption: each location is treated as a single timezone for day/time display, and compliance “day” logic uses stored timestamps (no splitting across timezones).

# Incident Tracker

## Goal
Teams report technical incidents, coordinate ownership and investigation,
track incidents through resolution, and document lessons in postmortems.

## Roles
- **Reporter:** create incidents, view incidents, and add timeline comments.
- **Engineer:** all reporter capabilities, plus take ownership, investigate,
  resolve, and write postmortem notes for incidents assigned to them.

## Workflow rules
- Status progression is `open` → `investigating` → `resolved`.
- Starting an investigation on an unassigned incident assigns it to that engineer.
- Only the assignee can change an assigned incident's status.
- Releasing an unresolved incident clears its assignee and reopens it.
- Only the assigned engineer can edit postmortem notes, and only after resolution.
- Incident creation and ownership actions are recorded in the timeline with the
  acting user's name.

## Implemented
- Cookie-based authentication using a JWT in an `httpOnly` cookie.
- Validated incident APIs, timeline, comments, assignment, and status changes.
- Reporter and engineer dashboards with reported/assigned and status filters.
- Incident search, severity filters, dashboard metrics, and pagination.
- Service health, SLA indicators, and related resolved incidents by service.
- Live incident detail updates with Socket.io.
- Postmortem notes and Markdown report generation for resolved incidents.
- New incident form with a live preview.
- Engineer account creation/promotion and role-specific incident seed scripts.
- Jest/Supertest API tests and client lint/build checks.

## Validation
- Server tests: `cd server && npm test`
- Client lint: `cd client && npm run lint`
- Client production build: `cd client && npm run build`
- Tests use `MONGO_URI_TEST`, which must point to a disposable database separate
  from the application database. The test suite drops that test database.

## Structure
- `client/`: React, Vite, React Router, Motion, and Socket.io client.
- `server/`: Node.js, Express, Mongoose, authentication, and Socket.io.
- `server/scripts/`: engineer account and incident seed scripts.
- `server/tests/`: Jest and Supertest API integration tests.

## Coding rules
- Keep changes focused and simple; follow existing project patterns.
- Validate user input and enforce role/ownership rules on the server.
- Add or update tests for behavior changes and run relevant checks.
- Never expose, read, or modify `.env` secrets; use placeholders in documentation.
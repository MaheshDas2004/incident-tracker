# Incident Tracker (MERN)

## Goal
Teams log technical incidents, track them until
resolved, and reuse past fixes.

## Roles
- reporter: create incidents, comment
- engineer: also assign to self, change status
  and resolve

## Rules of the workflow
- open -> investigating -> resolved
- Starting investigation assigns the engineer
- Only the assignee can change an assigned
  incident's status

## Done
- Cookie auth (JWT in httpOnly cookie)
- Incident APIs, timeline, past fixes by service
- React dashboard, new incident and detail pages
- Live incident updates (Socket.io)
- SLA timer, assignee
- Jest and Supertest tests

## Next
MTTA, then postmortem report

## Structure
- client/: React + Vite
- server/: Node, Express, Mongoose (CommonJS)

## Coding rules
Keep code simple. Validate input. Do not read
or change .env.
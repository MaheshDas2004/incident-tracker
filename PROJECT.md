# Incident Tracker (MERN)

## Goal
Teams log technical incidents, track them until
resolved, and reuse past fixes.

## Roles
- reporter: create incidents, comment
- engineer: also change status and add resolution

## Status flow
open -> investigating -> resolved

## Features
JWT login, incidents, timeline, past fixes by
service, live updates (Socket.io), postmortem report

## Structure
- client/: React + Vite
- server/: Node, Express, Mongoose (CommonJS)

## Done so far
- Server setup and MongoDB connection
- User and Incident models
- Register and login
- Incident APIs (create, list, details, comments,
  status updates, past fixes)

## Auth
Current: JWT sent as a Bearer header.
Next change: move JWT to an httpOnly cookie.

## Next
React screens: login, incident list, new incident,
incident details

## Rules
Keep code simple. Validate input. Do not read
or change .env.
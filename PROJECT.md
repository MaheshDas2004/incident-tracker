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
Server setup, models, register and login

## Rules
Keep code simple. Validate input. Do not read
or change .env.
Project: Incident Tracker (MERN)
Goal: Teams log technical incidents, track them
until resolved, and reuse past fixes.
Roles: reporter (create, comment),
engineer (change status, add resolution)
Status: open -> investigating -> resolved
Features: JWT login, incident CRUD, timeline, 
past fixes by service, live updates (Socket.io),
postmortem report
Structure: client/ (React, Vite),
server/ (Express, Mongoose, CommonJS)
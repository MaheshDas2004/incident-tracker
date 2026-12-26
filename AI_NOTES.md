# AI Development Notes (Code0)

## 1. Incident APIs
**Task:** Build authenticated incident APIs.
**Prompt:** Asked for create, list, filter, details with related resolved incidents, comments and engineer-only status updates, with validation.
**How Code0 helped:** Proposed a plan, which I reviewed and approved, then generated the controller and routes.
**What I verified:** Tested the endpoints in Postman, including role checks and status transitions. A status test that succeeded instead of failing turned out to be my test data: the
incident was already "investigating".
**Outcome:** APIs working and merged into main.
![alt text](image.png)
![alt text](image-1.png)

## 2. Cookie authentication
**Task:** Move JWT from Bearer header to httpOnly cookie.
**How Code0 helped:** Proposed a plan and made the changes.
**What I verified:** Rejected a repeated old plan, reviewed the new one, and tested login, /me, incidents and logout in Postman.
**Outcome:** Cookie auth working.
![alt text](image-2.png)
![alt text](image-3.png)

## 3.Frontend creation
**Task:** Create a React frontend for the incident tracker and the login page using desired structure and theme and animation tools.
**How Code0 helped:** Proposed a plan and generated the frontend code in my desired structure and theme.
**What I verified:** Reviewed the code and ran it. Logged in, created incidents, added comments, updated status, and logged out.
**Outcome:** Frontend working and merged into main.
![alt text](image-5.png)

## 4. Integration testing
**How Code0 helped:** Planned and wrote 8
Jest and Supertest tests using a separate test DB.
**What I verified:** Reviewed the database safety
check and ran the tests: 8/8 passed.
**Outcome:** Auth and incident workflows covered.
![alt text](image-4.png)

## 5. MTTA and acknowledgement timestamp
**Task:** Add optional acknowledgedAt and set it on the open-to-investigating transition, display average MTTA next to MTTR, and test acknowledgement timestamp persistence.
**How Code0 helped:** Proposed a plan and generated the code and tests.
**What I verified:** Reviewed the code and ran the tests: 8/8 passed.
**Outcome:** MTTA and acknowledgement timestamp working.
![alt text](image-6.png)


## 6. Dashboard and engineer-only features
**Task:** Create a dashboard with search, filters, and pagination, engineer-only "My incidents" filter, and engineer-only status updates.
**How Code0 helped:** Proposed a plan and generated the dashboard and engineer-only features.
**What I verified:** Reviewed the code and ran it. Logged in as reporter and engineer, created incidents, added comments, updated status, and logged out. Verified that the engineer-only features were only accessible to engineers.
**Outcome:** Dashboard and engineer-only features working.
![alt text](image-7.png)

## 7. Code0 workflow testing
**What Code0 tested:** Reporter and engineer incident creation, incident lifecycle and authorization, postmortem access and persistence, new-incident form behavior, Service health pagination, seed script behavior, logout, and API status/severity filters.

**Reported result:** Those completed checks passed. Browser checks for reported/assigned dashboard filters, dashboard empty states, and postmortem report generation were not completed. One focused Jest run was blocked by a MongoDB client metadata error; direct Supertest checks against a disposable database passed. A later focused API test run also passed (10/10).
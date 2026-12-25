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

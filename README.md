# RA Core

RA Core is a RIZ × ALK26 incident coordination workspace. Open the active queue to see the next action and impact, or inspect Service dependencies to trace which services could be affected by an upstream outage.

![Incident queue and next actions with sample data](docs/workflow.png)

## Walk through an incident

Register `Database` and `Orders API` in Workspace. Set `Orders API` to depend on `Database`. The Database entry will list Orders API under potential downstream impact. Add an incident for Orders API to bring its owner and runbook into the incident view. Dependencies use exact service names separated by commas. Keep names unique and update links when renaming services.

Start with Node 24+. Copy `.env.example` to `.env`, temporarily set `APP_PASSWORD` (12+ characters), and run `node --env-file-if-exists=.env server.mjs user workspace-admin admin`. Clear the password, run `npm start` and open http://127.0.0.1:3000. Configure `CHECK_TARGETS` for approved endpoint observations if needed.

Services and incidents are account-scoped. Downstream impact is computed from registered links. Incident statuses and next actions are entered by operators. Endpoint observations do not drive status changes or page responders. Check the API behavior with `npm test`.

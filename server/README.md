# Firebase backend tools

The production backend is managed Firebase Authentication and Cloud Firestore.
There are currently no Cloud Functions, HTTP server, production Admin SDK modules,
or custom server-side authentication handlers in this repository. This folder
contains the existing trusted local tools and backend permission tests.

- `scripts/seed-emulators.mjs` seeds fictional data into localhost only.
- `scripts/set-emulator-admin.mjs` and `emulator-admin-helper.mjs` assign or revoke
  claims only on the explicitly allowed local demo projects.
- `tests/` verifies Firestore permissions, moderation, and private saved baskets.
- Root `firestore.rules` is the deployed authorization boundary. Root
  `firestore.indexes.json` defines indexes; root Firebase configs connect them.

Run the root npm commands; there is no separate server installation or startup.
The root manifest and lockfile cover the client and local tooling. No server code
is included in the Hosting output (`client/dist`).

The browser's `client/src/services/adminService.js` uses the Firebase Web SDK under
Security Rules. It is not a trusted backend or Admin SDK module. Authentication,
validation, and basket calculations remain in the client to preserve behavior;
rules independently enforce database permissions.

If a future approved feature needs Cloud Functions or Admin SDK services, place
that runtime in `server/` with its own deployment manifest and explicit Firebase
Functions configuration. No placeholder runtime or deployment target is enabled.

Use managed credentials or Application Default Credentials for future trusted
cloud operations. Keep any local credential file outside the repository and
reference it through a server-only environment variable. Never use a `VITE_`
prefix for secrets, and never import private backend modules into client code.

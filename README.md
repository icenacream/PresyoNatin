# PresyoNatin

PresyoNatin is a community price comparison website for essential products in the Philippines. Shoppers can browse products and markets, compare reported prices, and estimate the cost of a shopping basket. Members can submit prices, and administrators review reports before they appear publicly.

The frontend uses React, Vite, React Router, and the modular Firebase Web SDK.
Firebase Authentication and Cloud Firestore provide the managed backend.

```text
client/
  public/                  Static logos and browser icons
  src/
    assets/icons/          Generated Iconify definitions
    components/            Reusable interface elements
    config/                Demo/live mode selection
    fixtures/              Labeled demo data
    hooks/                 Reusable React behavior
    layouts/               Site header, footer, and admin sidebar
    pages/                 Route screens and dashboard screens
    services/              Client-side Firebase operations
    styles/                Shared CSS and design tokens
    utils/                 Pure validation and comparison helpers
  scripts/                 Build guard, output audit, icon generation
  tests/unit/              Node unit tests
  tests/                   Route, mode, and browser checks
  .env.example             Public Web app configuration template
  .env.emulator.example    Fake localhost configuration template
  index.html
  vite.config.js
server/
  scripts/                 Trusted emulator-only administration and seeding
  tests/                   Firestore Security Rules tests
  README.md                Backend responsibilities and credential boundary
tests/integration/         Authentication and client/Firebase integration
scripts/                   Shared emulator runner and Hosting verification
firebase.json              Hosting and interactive emulator configuration
firebase.test.json         Isolated test emulator configuration
firestore.rules            Database authorization
firestore.indexes.json     Database indexes
package.json               Root commands and dependencies
package-lock.json          Single npm lockfile
```

Run all commands from the repository root. Use Node.js compatible with the locked
toolchain (22.12+ or a supported newer LTS) and npm. Java 21+ is needed for the
Firestore emulator. The browser check uses local Chrome; set `CHROME_PATH` if it
is not at the script's Windows default location.

```powershell
npm.cmd ci
Copy-Item client/.env.example client/.env.local
npm.cmd run dev
```

Copy the example only on a new checkout; preserve existing local configuration.
The default example selects labeled demo mode. For live mode, set the public
Firebase Web app values and `VITE_DATA_MODE=live` in `client/.env.local`.
All `VITE_` values are browser-visible configuration, even when their file is
ignored by Git. Private credentials must stay outside `client/` and preferably
outside the repository. Do not place service account JSON in `public/`.

For local Firebase development, copy `client/.env.emulator.example` to
`client/.env.emulator.local`. Run `npm.cmd run emulators` in one terminal, then
`npm.cmd run emulators:seed` and `npm.cmd run dev:emulators` in another. The seed
and admin helper operate only on localhost demo projects. To grant a local test
account administrator access, run `npm.cmd run emulators:admin -- EMAIL` after
creating that account. This does not change a production account.

```powershell
npm.cmd test
npm.cmd run test:render
npm.cmd run test:mode
npm.cmd run test:auth
npm.cmd run test:firebase
npm.cmd run test:browser
npm.cmd run build
```

Run emulator suites sequentially because they share test ports. There is no
configured lint command. `npm.cmd run icons:sync` regenerates the checked-in
icon definitions from the installed collections. React component files use
PascalCase, helpers use camelCase, and command scripts use kebab-case.

For a release, configure public live Firebase values in
`client/.env.production.local`, with `VITE_USE_EMULATORS=false`. Then run:

```powershell
npm.cmd run build:release
npm.cmd run test:hosting
npm.cmd run preview
```

The release guard rejects demo/emulator configuration; the output audit checks
for unintended public files and known private/development markers. Hosting serves
only `client/dist`, including SPA deep links and the existing security/cache
headers. Any old root `dist/` is obsolete and is not deployed.

Publishing is a separate authorized action. From an authenticated developer
terminal, the existing Hosting command is
`npx firebase deploy --only hosting --project presyonatin`. Rules and indexes use
`npx firebase deploy --only firestore --project presyonatin` when separately
authorized. Neither command deploys a Functions runtime. A local build or emulator
pass does not verify cloud rules, authorized domains, indexes, or real credentials.

See [server/README.md](server/README.md) for the backend boundary. Project planning
notes under `docs/` remain local and Git-ignored, as previously requested.

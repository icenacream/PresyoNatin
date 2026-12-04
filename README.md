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
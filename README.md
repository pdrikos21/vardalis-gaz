# Vardalis Gaz

[![CI](https://github.com/pdrikos21/vardalis-gaz/actions/workflows/ci.yml/badge.svg)](https://github.com/pdrikos21/vardalis-gaz/actions/workflows/ci.yml)

**[Live demo](https://pdrikos21.github.io/vardalis-gaz/)**: a static copy of the
public pages on GitHub Pages, including the
[3D sections](https://pdrikos21.github.io/vardalis-gaz/styleguide/3d) and the
[design system](https://pdrikos21.github.io/vardalis-gaz/styleguide). Forms and
the step-by-step guide need the server, so they are turned off there.

The website and content management system of **Vardalis Gaz**, a natural gas,
heating and plumbing company in Athens, Greece. Built end to end by
[Panagiotis Drikos](https://github.com/pdrikos21): design system, frontend,
CMS, tests and the production setup on a single server.

Every page, menu, price and text is editable by the company through the admin
panel, without a developer.

## Highlights

- **Fully editable CMS** (Payload CMS 3): pages built from 19 content blocks,
  services and categories, projects with before/after photos, suppliers, team,
  testimonials, live preview on phone, tablet and desktop, drafts and version
  history.
- **Interactive 3D "gas journey"** (three.js): a cut-away house that follows
  the scroll with a critically damped spring and a camera on a spline. It loads
  only when the visitor reaches it, adapts its resolution to the device and
  falls back gracefully if WebGL is lost.
- **"See the difference"**: a thermal-camera comparison with live meters.
- **Savings calculator** (heating oil to natural gas) with prices the company
  updates from the admin.
- **"What do I need?" guide**: a short decision tree that ends in the right
  service and a pre-filled quote request. It works without JavaScript.
- **Customer inquiries**: email to the company and confirmation to the
  customer, CSV export for Excel, spam protection without a CAPTCHA (honeypot,
  signed timing, rate limit on hashed IPs) and automatic deletion after 24
  months.
- **Privacy-friendly analytics**: daily totals of page views, calls and emails,
  with no cookies, no IP addresses and no third parties, so no consent banner.
- **Migration from the old WordPress site**: content and photos imported as
  drafts, and 301 redirects for all 28 old URLs to keep the Google ranking.
- **SEO**: sitemap, canonical URLs, schema.org structured data (HVACBusiness,
  Plumber), indexing switched on only for the final site.
- **Security**: Content-Security-Policy with nonces, HSTS and other security
  headers, admin roles, secure cookies, error logging with personal data
  removed.

## Screenshots

**The gas journey**: a cut-away house in 3D that follows the scroll, station
by station, from the street to a warm home.

![The 3D gas journey following the scroll](docs/screenshots/gas-journey.webp)

**Home page**, on desktop and on a phone:

<p>
  <img src="docs/screenshots/home-desktop.jpg" alt="Home page on desktop" width="72%">
  <img src="docs/screenshots/home-mobile.jpg" alt="Home page on a phone" width="24%">
</p>

**See the difference**: a thermal-camera comparison of an old oil boiler and
natural gas, with live meters.

<p>
  <img src="docs/screenshots/thermal-desktop.jpg" alt="Thermal camera comparison on desktop" width="72%">
  <img src="docs/screenshots/thermal-mobile.jpg" alt="Thermal camera comparison on a phone" width="24%">
</p>

**Savings calculator** with prices the company updates from the admin:

<p>
  <img src="docs/screenshots/savings-desktop.jpg" alt="Savings calculator on desktop" width="72%">
  <img src="docs/screenshots/savings-mobile.jpg" alt="Savings calculator on a phone" width="24%">
</p>

**Admin panel**: every page is built from content blocks, with Live Preview
on phone, tablet and desktop.

![The admin panel with Live Preview](docs/screenshots/admin-desktop.jpg)

<details>
<summary>More screenshots: services, "What do I need?" guide</summary>

<p>
  <img src="docs/screenshots/services-desktop.jpg" alt="Services on desktop" width="72%">
  <img src="docs/screenshots/services-mobile.jpg" alt="Services on a phone" width="24%">
</p>
<p>
  <img src="docs/screenshots/wizard-desktop.jpg" alt="The What do I need guide on desktop" width="72%">
  <img src="docs/screenshots/wizard-mobile.jpg" alt="The What do I need guide on a phone" width="24%">
</p>

</details>

The screenshots come from the development database with the company's real
content and are made by one command (`pnpm portfolio`, Playwright).

## Quality gates

Every push runs in CI (GitHub Actions):

| Job        | What it checks                                                                                                               |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Quality    | TypeScript, ESLint, Prettier, migrations in sync with the collections, ShellCheck, Compose file                              |
| Tests      | 469 integration tests (Vitest) and 150+ E2E tests on desktop and mobile (Playwright) with PostgreSQL                         |
| Lighthouse | Mobile budgets on 7 pages: Accessibility and Best Practices 95+, Performance 95+ on public pages, SEO 100, LCP 2.5 s or less |
| Stack      | The real production stack: Docker Compose, HTTPS through Caddy, backup, restore and the server watch                         |

More budgets: CLS 0.1 or less, Total Blocking Time 200 ms or less, JavaScript
250 KB or less and 1 MB per page (compressed).

### Lighthouse scores

<!-- lighthouse:start -->

| Page               | Performance | Accessibility | Best Practices | SEO |
| ------------------ | ----------- | ------------- | -------------- | --- |
| Home               | 100         | 100           | 100            | 100 |
| Services           | 100         | 100           | 100            | 100 |
| Projects           | 100         | 100           | 100            | 100 |
| Contact form       | 99          | 100           | 100            | 100 |
| Savings calculator | 98          | 100           | 100            | 100 |
| 3D sections        | 98          | 100           | 100            | -   |

Lighthouse CI, mobile emulation with a throttled network, median of 3 runs on the production build (2026-12-29). The 3D sections page is internal (noindex), so SEO does not apply.

<!-- lighthouse:end -->

## Tech stack

| Area       | Tools                                                                     |
| ---------- | ------------------------------------------------------------------------- |
| Frontend   | Next.js 16 (App Router), React 19 with the React Compiler, Tailwind CSS 4 |
| 3D         | three.js                                                                  |
| CMS        | Payload CMS 3, Lexical rich text                                          |
| Data       | PostgreSQL 17, Drizzle (through Payload), Zod for the environment         |
| Testing    | Vitest, Playwright, Lighthouse CI                                         |
| Production | Docker Compose, Caddy (automatic HTTPS), Ubuntu 24.04                     |
| Tooling    | TypeScript, ESLint, Prettier, pnpm, GitHub Actions, Dependabot            |

## Architecture

```mermaid
flowchart LR
    visitor([Visitor]) -->|HTTPS| caddy
    editor([Company staff]) -->|HTTPS /admin| caddy
    subgraph server [Ubuntu server, Docker Compose]
        caddy[Caddy<br/>HTTPS, redirects] --> app[Next.js + Payload<br/>site, admin, API]
        app --> db[(PostgreSQL)]
        backup[Backup<br/>nightly dump and photos] --> db
    end
    app -->|email| smtp[SMTP]
    app -.->|photos, optional| r2[Cloudflare R2]
    watch[Hourly watch] --> hc[Healthchecks.io]
    uptime[UptimeRobot] -->|/api/health| caddy
```

Only Caddy is reachable from the internet. The app and the database have no
published ports.

## Getting started

Requirements: Node.js 24 (see `.node-version`), pnpm 11 and Docker.

```bash
cp .env.example .env      # set PAYLOAD_SECRET to 64 random hex characters
pnpm db:up                # PostgreSQL in Docker
pnpm install
pnpm dev
```

- Website: http://localhost:3000
- Admin: http://localhost:3000/admin (asks for the first administrator)

## Scripts

| Command                                    | What it does                                                |
| ------------------------------------------ | ----------------------------------------------------------- |
| `pnpm dev`                                 | Development server with hot reload                          |
| `pnpm build`                               | Production build                                            |
| `pnpm db:up` / `pnpm db:down`              | Start / stop PostgreSQL                                     |
| `pnpm typecheck`                           | TypeScript                                                  |
| `pnpm lint` / `pnpm format`                | ESLint / Prettier                                           |
| `pnpm test:int`                            | Integration tests (separate test database)                  |
| `pnpm test:e2e`                            | E2E tests (desktop and mobile)                              |
| `pnpm e2e:install`                         | Chromium for Playwright (once)                              |
| `pnpm lhci`                                | Lighthouse budgets (after `pnpm build`)                     |
| `pnpm portfolio`                           | Screenshots and the 3D animation for this README            |
| `pnpm portfolio:lighthouse`                | Lighthouse scores table for this README (after `pnpm lhci`) |
| `pnpm demo`                                | Static demo of the public pages in `demo-dist/`             |
| `pnpm demo:publish`                        | The same, published to GitHub Pages (branch `gh-pages`)     |
| `pnpm migrate:create`                      | New database migration after a collection change            |
| `pnpm prod:up` / `pnpm prod:down`          | The production image locally on port 3001                   |
| `pnpm legacy:fetch` / `pnpm legacy:import` | Migration of the old WordPress site (done once)             |

Tests always use the separate database `vardalis_gaz_test`
(`TEST_DATABASE_URL`), never the development one. The E2E tests start their
own server on port 3100.

## Production

The site runs on one Ubuntu server with Docker Compose (`deploy/`):

- **Caddy** gets and renews the HTTPS certificate, redirects `http` to `https`
  and the bare domain to `www`.
- **Nightly backups** of the database and photos (14 daily, 8 weekly), each
  file verified before it is kept, and a one-command restore that is tested in
  CI.
- **One-command deploy** from Windows (`deploy/publish.ps1`) or the **Deploy**
  workflow in GitHub Actions: build, backup, start, health check, and automatic
  rollback to the previous version if the new one is not healthy.
- **Server hardening** with one script: SSH keys only, no root login,
  firewall, fail2ban, automatic security updates.
- **Monitoring**: an hourly watch (containers, HTTPS, certificate expiry,
  disk, last backup) reporting to Healthchecks.io, and an external uptime
  check every 5 minutes.

## Documentation

The detailed documentation is in Greek, the language of the project and the
company:

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): every technical decision,
  section by section
- [docs/ROADMAP.md](docs/ROADMAP.md): what was built, wave by wave

## License

Copyright (c) 2026 Panagiotis Drikos. All rights reserved. The source code is
public to be read, not reused: see [LICENSE](LICENSE). The name, logos and
content of Vardalis Gaz belong to the company.

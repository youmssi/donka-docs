![Donka documentation](.github/assets/banner.svg)

<h1 align="center">Donka documentation</h1>

<p align="center">
    Evaluate, integrate and run Donka, in English and French
</p>

<p align="center">
    <a href="https://github.com/youmssi/donka-docs/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/youmssi/donka-docs/ci.yml?branch=develop&label=CI" alt="CI"/></a>
    <a href="https://github.com/youmssi/donka-docs/actions/workflows/deploy.yml"><img src="https://img.shields.io/github/actions/workflow/status/youmssi/donka-docs/deploy.yml?branch=develop&label=deploy" alt="Deploy"/></a>
    <a href="https://scorecard.dev/viewer/?uri=github.com/youmssi/donka-docs"><img src="https://api.securityscorecards.dev/projects/github.com/youmssi/donka-docs/badge" alt="OpenSSF Scorecard"/></a>
    <img src="https://img.shields.io/badge/Fumadocs-Next.js-000?logo=nextdotjs&logoColor=white" alt="Fumadocs on Next.js"/>
    <img src="https://img.shields.io/badge/i18n-English%20%C2%B7%20Fran%C3%A7ais-1d4f91" alt="English and French"/>
    <a href="https://github.com/youmssi/donka"><img src="https://img.shields.io/badge/part%20of-Donka-1d4f91" alt="Part of Donka"/></a>
</p>

<p align="center">
    <a href="https://github.com/youmssi/donka">Donka Studio</a> ·
    <a href="https://github.com/youmssi/donka-runtime">Donka Runtime</a> ·
    <a href="https://github.com/youmssi/donka-cli">Donka CLI</a> ·
    <a href="https://github.com/youmssi/fieldkit">Fieldkit</a> ·
    <a href="CONTRIBUTING.md">Contributing</a> ·
    <a href="https://github.com/youmssi/donka/blob/develop/SECURITY.md">Security</a>
</p>

## Introduction

The documentation of Donka, the decision platform for lenders: what it does, how to start, how to
integrate it with a core banking system and channels, how to operate it, and the evidence a bank's
security team asks for. Every page is in English and French, and each version of the site matches
one release of Studio, the Runtime and the CLI.

## What it holds

- **Get started and how-to guides**: found by keyword, with screens taken from the release they
  describe
- **Integrate**: the decision API, input contracts, connectors, the CLI and CI/CD
- **Operate**: installation, upgrades, backups, limits and performance
- **Trust**: the architecture, the decision records, security answers and evidence
- **References**: Studio's and the Runtime's OpenAPI documents and the CLI's commands, generated
  from each release, and PDFs of every page

## Versions

`release-manifest.json` lists each documentation version and pins it to exact Studio, Runtime and
CLI refs: tags for a release, commits for the development snapshot. Each version is built from its
own sources, with its generated references and its PDFs. The current version sits at the site's
root and every other one under `/v/<id>/`; a version menu on every page links them.

To publish a new release, add an entry with the three tags to the top of `release-manifest.json`
and make it `current`.

## Quick start

Use Node 22+ and pnpm 10.33.0:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the development server's local address at /en/ or /fr/. On Windows, run the commands in
WSL.

## Verify and preview

```sh
pnpm format:check
pnpm lint
pnpm types:check
pnpm test
pnpm build:site
pnpm check:links site
pnpm audit:security
pnpm exec playwright install chromium
pnpm test:e2e
pnpm start
```

`pnpm build:site` writes every version to site/ (`pnpm build` builds the current
version alone into out/). Serve site/ with any static HTTP server that supports
directory index files. The root page offers English and French links.
Search loads an exported local index and requires no hosted search service.
No browser code, fonts or diagrams load from a CDN.

Build and type-check assemble `content/docs/evidence/` and `public/evidence/`
from the pins of the version being built. These generated directories are
ignored by Git. `pnpm build:site` keeps each version's sources in
`.sources/<version>/` (`DONKA_DOCS_SOURCES_ROOT`), cloning a missing one at its
pinned ref; it also needs Rust, to export the Runtime's OpenAPI document. `pnpm
build` and `pnpm dev` read one version's sources from `DONKA_DOCS_SOURCES_DIR`
(by default, the repositories beside this one).
The downloadable `source-manifest.json` records the source revisions and hashes
of the original files. Source guides in the product repositories remain
authoritative.

The link checker resolves relative and absolute internal links, assets and
fragment targets. Its tests include missing pages, missing anchors and malformed
URLs. Playwright runs against the actual static server, with no browser retries.
CI retains its synthetic screenshots and reports as artifacts; it publishes no site (the Deploy
workflow does).

## Deployment

The site is hosted on Vercel. Vercel's own builder lacks Rust and Chromium, so its Git builds are
off (`vercel.json`). After each push to `develop`, `.github/workflows/deploy.yml` runs
`pnpm build:site` and `pnpm check:links site`, turns `site/` into Vercel's Build Output with
`vercel build` (`deploy/vercel.json`: trailing slashes, the site's 404 page) and deploys it to
production. It can also be run by hand from the Actions tab.

It does nothing until the repository has these settings, under Secrets and variables, Actions:

| Name                | Kind     | Value                                                                           |
| ------------------- | -------- | ------------------------------------------------------------------------------- |
| `VERCEL_ORG_ID`     | Variable | The Vercel team's ID (`team_…`), under the team's settings                      |
| `VERCEL_PROJECT_ID` | Variable | The `donka-docs` project's ID (`prj_…`), under the project's settings           |
| `VERCEL_TOKEN`      | Secret   | A token scoped to that team, created and entered by the Vercel account's holder |

## What the site claims

The site does not claim that a five-minute published-image install, external
penetration test or release gate has passed.
The Donka mark in public/donka-mark.svg follows Studio's docs/brand/README.md.

## Contributing

Read [AGENTS.md](AGENTS.md) and [CONTRIBUTING.md](CONTRIBUTING.md) first. Source guides in the
product repositories remain authoritative; a page here that copies one names it.

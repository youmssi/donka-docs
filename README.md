# Donka documentation

[![CI](https://img.shields.io/github/actions/workflow/status/youmssi/donka-docs/ci.yml?branch=develop&label=CI)](https://github.com/youmssi/donka-docs/actions/workflows/ci.yml)
[![Deploy](https://img.shields.io/github/actions/workflow/status/youmssi/donka-docs/deploy.yml?branch=develop&label=deploy)](https://github.com/youmssi/donka-docs/actions/workflows/deploy.yml)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/youmssi/donka-docs/badge)](https://scorecard.dev/viewer/?uri=github.com/youmssi/donka-docs)
[![English and French](https://img.shields.io/badge/i18n-English%20%C2%B7%20Fran%C3%A7ais-1d4f91)](content/docs)
[![Part of Donka](https://img.shields.io/badge/part%20of-Donka-1d4f91)](https://github.com/youmssi/donka)

[Donka Studio](https://github.com/youmssi/donka) · [Donka Runtime](https://github.com/youmssi/donka-runtime) ·
[Donka CLI](https://github.com/youmssi/donka-cli) · [Security](https://github.com/youmssi/donka/blob/develop/SECURITY.md) ·
[Contributing](CONTRIBUTING.md)

The documentation of Donka, the decision platform for lenders: what it does, how to start, how to
integrate it with a core banking system and channels, how to operate it, and the evidence a bank's
security team asks for. Every page is in English and French, and each version of the site matches
one release of Studio, the Runtime and the CLI.

Static English/French product documentation built with Fumadocs and Next.js.
`release-manifest.json` lists each documentation version and pins it to exact
Studio, Runtime and CLI refs: tags for a release, commits for the development
snapshot. Each version is built from its own sources, with its generated
Studio/Runtime OpenAPI and CLI references and its PDFs. The current version sits
at the site's root and every other one under `/v/<id>/`; a version menu on every
page links them.

To publish a new release, add an entry with the three tags to the top of
`release-manifest.json` and make it `current`.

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

## Development

Use Node 22+ and pnpm 10.33.0:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

In the Donka workspace, use node ../.tools/node_modules/pnpm/bin/pnpm.cjs instead
of the global pnpm. On Windows, run dependency and verification commands in
Ubuntu WSL; a native Linux checkout avoids mounted-filesystem build overhead.
Open the development server's local address at /en/ or /fr/.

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

## What the site claims

The site does not claim that a five-minute published-image install, external
penetration test or release gate has passed.
The domain remains the owner's decision. Read AGENTS.md and
CONTRIBUTING.md before contributing.

The Donka mark in public/donka-mark.svg follows Studio's docs/brand/README.md.

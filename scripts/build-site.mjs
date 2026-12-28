// Builds every documentation version the release manifest lists into one static site: the
// current version at the root, each other version under /v/<id>/, each from its own pinned
// Studio, Runtime and CLI sources. The version menu links them; check:links then checks the whole.
//
// Sources: DONKA_DOCS_SOURCES_ROOT/<version>/<directory> (default .sources). A missing checkout is
// cloned at the pinned ref; an existing one must already be at it.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { basePathOf, readManifest } from './docs-version.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcesRoot = path.resolve(root, process.env.DONKA_DOCS_SOURCES_ROOT ?? '.sources');
const site = path.resolve(root, process.env.DONKA_DOCS_SITE_DIR ?? 'site');
const manifest = await readManifest();
const { repositories } = JSON.parse(await readFile(path.join(root, 'content-sources.json'), 'utf8'));

function run(command, args, options = {}) {
  execFileSync(command, args, { stdio: 'inherit', cwd: root, ...options });
}

// With DONKA_SOURCES_TOKEN, a token that can read the private repositories (Studio's), every git
// command run from here sends it to GitHub in a header, as actions/checkout does, so it never
// appears in a URL or a log. The partial clones fetch blobs later, so the header stays for the
// whole build, the assembly included.
if (process.env.DONKA_SOURCES_TOKEN) {
  const basic = Buffer.from(`x-access-token:${process.env.DONKA_SOURCES_TOKEN}`).toString('base64');
  Object.assign(process.env, {
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
    GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${basic}`,
  });
}

function commitOf(directory, ref) {
  return execFileSync('git', ['-C', directory, 'rev-parse', `${ref}^{commit}`], { encoding: 'utf8' }).trim();
}

/** Puts each repository of a version at its pinned ref, cloning what is missing. */
function checkout(version) {
  const directory = path.join(sourcesRoot, version.id);
  for (const [key, repository] of Object.entries(repositories)) {
    const { ref } = version.repositories[key];
    const target = path.join(directory, repository.directory);
    if (!existsSync(target)) {
      run('git', ['clone', '--quiet', '--filter=blob:none', repository.url, target]);
      run('git', ['-C', target, 'checkout', '--quiet', '--detach', ref]);
    }
    const head = execFileSync('git', ['-C', target, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    if (head !== commitOf(target, ref)) throw new Error(`${target} is not at ${key} ${ref}`);
  }
  return directory;
}

/** What the generated references read: the CLI's built `--help` and the Runtime's OpenAPI. */
function prepare(version, directory) {
  const cli = path.join(directory, repositories.cli.directory);
  run('pnpm', ['--dir', cli, 'install', '--frozen-lockfile']);
  run('pnpm', ['--dir', cli, 'build']);
  const runtime = path.join(directory, repositories.runtime.directory);
  const openapi = execFileSync(
    'cargo',
    ['run', '--quiet', '--manifest-path', path.join(runtime, 'Cargo.toml'), '--locked', '--example', 'export-openapi'],
    {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'inherit'],
      env: {
        ...process.env,
        SERVICE_VERSION: version.id,
        // One target directory for every version: later versions build only what changed.
        CARGO_TARGET_DIR: process.env.CARGO_TARGET_DIR ?? path.join(sourcesRoot, 'target'),
      },
    },
  );
  return writeFile(path.join(runtime, 'openapi.json'), openapi);
}

await rm(site, { recursive: true, force: true });
// The current version first: it owns the site's root.
const ordered = [...manifest.versions].sort(
  (a, b) => Number(b.id === manifest.current) - Number(a.id === manifest.current),
);
for (const version of ordered) {
  const directory = checkout(version);
  await prepare(version, directory);
  const env = { ...process.env, DONKA_DOCS_VERSION: version.id, DONKA_DOCS_SOURCES_DIR: directory };
  run('node', ['scripts/assemble-sources.mjs'], { env });
  await rm(path.join(root, 'out'), { recursive: true, force: true });
  run('pnpm', ['exec', 'next', 'build'], { env });
  const destination = path.join(site, `.${basePathOf(manifest, version.id)}`);
  await mkdir(destination, { recursive: true });
  await cp(path.join(root, 'out'), destination, { recursive: true });
  run('node', ['scripts/export-pdfs.mjs'], { env: { ...env, DONKA_DOCS_SITE_DIR: site } });
  console.log(`built ${version.id} at ${path.relative(root, destination) || '.'}`);
}

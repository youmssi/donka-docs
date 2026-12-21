import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { assetUrl, guideScreens } from './guide-screens.mjs';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

async function archive(files) {
  const work = await mkdtemp(path.join(tmpdir(), 'guide-screens-test-'));
  for (const [name, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(work, name)), { recursive: true });
    await writeFile(path.join(work, name), content);
  }
  const file = path.join(work, 'out.tar.gz');
  execFileSync('tar', ['-czf', file, '-C', work, 'guide-screens']);
  return readFile(file);
}

const index = JSON.stringify({ commit: 'abc', locales: ['en', 'fr'], guides: { release: 1 } });
const serve =
  (body, status = 200) =>
  async () =>
    new Response(body, { status });

test('the asset of a tagged Studio release', () => {
  assert.equal(assetUrl('v0.4.0'), 'https://github.com/youmssi/donka/releases/download/v0.4.0/guide-screens.tar.gz');
});

test('a release with screens puts them in place', async () => {
  const target = path.join(await mkdtemp(path.join(tmpdir(), 'guides-')), 'guides');
  const body = await archive({
    'guide-screens/index.json': index,
    'guide-screens/en/release-1.png': PNG,
    'guide-screens/fr/release-1.png': PNG,
  });
  const found = await guideScreens({ tag: 'v0.4.0', target, fetchImpl: serve(body) });
  assert.deepEqual(found.guides, { release: 1 });
  assert.ok(existsSync(path.join(target, 'fr', 'release-1.png')));
});

test('a release without screens, or no tag, leaves none', async () => {
  const target = path.join(await mkdtemp(path.join(tmpdir(), 'guides-')), 'guides');
  await mkdir(target);
  assert.equal(await guideScreens({ tag: 'v0.3.0', target, fetchImpl: serve('', 404) }), null);
  assert.equal(existsSync(target), false);
  assert.equal(await guideScreens({ tag: null, target }), null);
});

test('an archive with other files or a missing picture is refused', async () => {
  const target = path.join(await mkdtemp(path.join(tmpdir(), 'guides-')), 'guides');
  const extra = await archive({ 'guide-screens/index.json': index, 'guide-screens/run.sh': 'echo' });
  await assert.rejects(guideScreens({ tag: 'v1', target, fetchImpl: serve(extra) }), /Unexpected entries/);
  const missing = await archive({ 'guide-screens/index.json': index, 'guide-screens/en/release-1.png': PNG });
  await assert.rejects(guideScreens({ tag: 'v1', target, fetchImpl: serve(missing) }), /lack fr\/release-1.png/);
});

test('a download failure stops a CI build but not a local one', async () => {
  const target = path.join(await mkdtemp(path.join(tmpdir(), 'guides-')), 'guides');
  const offline = async () => {
    throw new Error('offline');
  };
  await assert.rejects(guideScreens({ tag: 'v1', target, fetchImpl: offline, strict: true }), /Cannot download/);
  assert.equal(await guideScreens({ tag: 'v1', target, fetchImpl: offline, strict: false }), null);
  await assert.rejects(guideScreens({ tag: 'v1', target, fetchImpl: serve('', 500) }), /answered 500/);
});

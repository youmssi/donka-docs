import assert from 'node:assert/strict';
import test from 'node:test';
import { basePathOf, checkManifest, selectVersion } from './docs-version.mjs';

const release = {
  id: '0.2',
  releasedAt: '2026-12-11',
  repositories: { studio: { ref: 'v0.2.0', tag: 'v0.2.0' }, cli: { ref: 'v0.4.0', tag: 'v0.4.0' } },
};
const development = {
  id: 'development',
  releasedAt: null,
  repositories: { studio: { ref: 'a'.repeat(40), tag: null } },
};

test('builds the current release at the root and the others under /v/<id>', () => {
  const manifest = { current: '0.2', versions: [release, development] };
  assert.equal(basePathOf(manifest, '0.2'), '');
  assert.equal(basePathOf(manifest, 'development'), '/v/development');
  assert.equal(selectVersion(manifest, {}).version.id, '0.2');
  assert.equal(selectVersion(manifest, { DONKA_DOCS_VERSION: 'development' }).basePath, '/v/development');
  assert.throws(() => selectVersion(manifest, { DONKA_DOCS_VERSION: '9.9' }), /Unknown documentation version/);
});

test('refuses a release that pins an untagged revision', () => {
  const untagged = {
    ...release,
    repositories: { ...release.repositories, cli: { ref: 'b'.repeat(40), tag: null } },
  };
  assert.throws(() => checkManifest({ current: '0.2', versions: [untagged] }), /must pin a published tag.*cli/);
  const mismatched = {
    ...release,
    repositories: { ...release.repositories, studio: { ref: 'main', tag: 'v0.2.0' } },
  };
  assert.throws(() => checkManifest({ current: '0.2', versions: [mismatched] }), /studio/);
});

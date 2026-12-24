import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERSION_ID = /^[a-z0-9][a-z0-9._-]*$/;

/** Where a version is published: the current one at the site's root, the others under /v/<id>. */
export function basePathOf(manifest, id) {
  return id === manifest.current ? '' : `/v/${id}`;
}

/** Checks the release manifest: unique, well-formed ids and a current version among them. */
export function checkManifest(manifest) {
  if (!Array.isArray(manifest.versions)) throw new Error('The release manifest must contain a versions array.');
  const ids = manifest.versions.map((version) => version.id);
  if (ids.some((id) => typeof id !== 'string' || !VERSION_ID.test(id)) || new Set(ids).size !== ids.length) {
    throw new Error('The release manifest must name each version once, with a lowercase id.');
  }
  for (const version of manifest.versions) {
    if (!version.releasedAt) continue;
    // A release is documented from what was published, never from an untagged revision.
    const untagged = Object.entries(version.repositories ?? {}).filter(
      ([, pin]) => typeof pin?.tag !== 'string' || pin.ref !== pin.tag,
    );
    if (untagged.length > 0 || Object.keys(version.repositories ?? {}).length === 0) {
      throw new Error(
        `Release ${version.id} must pin a published tag in every repository: ${untagged.map(([key]) => key).join(', ')}`,
      );
    }
  }
  if (!ids.includes(manifest.current)) {
    throw new Error(`Unknown current documentation version: ${manifest.current}`);
  }
  return manifest;
}

/**
 * Whether something that starts at version `since` belongs in version `id`. The manifest lists
 * versions newest first; without `since`, it belongs everywhere.
 */
export function availableIn(manifest, id, since) {
  if (!since) return true;
  const ids = manifest.versions.map((version) => version.id);
  if (!ids.includes(since)) throw new Error(`Unknown documentation version in since: ${since}`);
  return ids.indexOf(id) <= ids.indexOf(since);
}

/** The version being built: DONKA_DOCS_VERSION, or the manifest's current version. */
export function selectVersion(manifest, env = process.env) {
  checkManifest(manifest);
  const id = env.DONKA_DOCS_VERSION || manifest.current;
  const version = manifest.versions.find((entry) => entry.id === id);
  if (!version) throw new Error(`Unknown documentation version: ${id}`);
  return { version, basePath: basePathOf(manifest, id) };
}

export async function readManifest() {
  return JSON.parse(await readFile(path.join(root, 'release-manifest.json'), 'utf8'));
}

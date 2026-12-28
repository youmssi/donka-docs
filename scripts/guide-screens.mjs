// The how-to guides' screens are taken by Studio's live journeys and attached to each Studio
// release as guide-screens.tar.gz (DNK-115). This puts the pinned release's screens in
// public/guides/, where the GuideScreen component finds them. A release made before the guides
// has none: the guides then show their steps without pictures.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ENTRY = /^guide-screens\/(?:(?:en|fr)\/(?:[a-z]+(?:-[a-z]+)*-[1-9][0-9]*\.png)?|index\.json)?$/;

const REPOSITORY = 'youmssi/donka';

export function assetUrl(tag) {
  return `https://github.com/${REPOSITORY}/releases/download/${encodeURIComponent(tag)}/guide-screens.tar.gz`;
}

/**
 * Downloads the archive of a release. A public release's asset opens by its URL; once Studio's
 * repository is private, DONKA_SOURCES_TOKEN (a token that can read it) finds the asset through
 * the API. A 404 means the release has no screens.
 */
async function download(tag, fetchImpl, token) {
  if (!token) return fetchImpl(assetUrl(tag), { redirect: 'follow' });
  const headers = { authorization: `Bearer ${token}`, 'x-github-api-version': '2022-11-28' };
  const release = await fetchImpl(
    `https://api.github.com/repos/${REPOSITORY}/releases/tags/${encodeURIComponent(tag)}`,
    { headers: { ...headers, accept: 'application/vnd.github+json' } },
  );
  if (!release.ok) return release;
  const asset = (await release.json()).assets?.find((item) => item.name === 'guide-screens.tar.gz');
  if (!asset) return new Response(null, { status: 404 });
  // The asset redirects to storage on another host, which the redirect reaches without the token.
  return fetchImpl(asset.url, { headers: { ...headers, accept: 'application/octet-stream' }, redirect: 'follow' });
}

/** Checks a downloaded archive's entries, then the index it carries against its files. */
export async function unpack(archive, target) {
  const entries = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const unexpected = entries.filter((entry) => !ENTRY.test(entry));
  if (unexpected.length > 0) throw new Error(`Unexpected entries in the guide screens: ${unexpected.join(', ')}`);
  const work = await mkdtemp(path.join(tmpdir(), 'guide-screens-'));
  try {
    execFileSync('tar', ['-xzf', archive, '-C', work, '--no-same-owner', '--no-same-permissions']);
    const folder = path.join(work, 'guide-screens');
    const index = JSON.parse(await readFile(path.join(folder, 'index.json'), 'utf8'));
    for (const locale of index.locales) {
      for (const [guide, steps] of Object.entries(index.guides)) {
        for (let step = 1; step <= steps; step += 1) {
          if (!existsSync(path.join(folder, locale, `${guide}-${step}.png`))) {
            throw new Error(`The guide screens lack ${locale}/${guide}-${step}.png`);
          }
        }
      }
    }
    await rm(target, { recursive: true, force: true });
    await cp(folder, target, { recursive: true });
    return index;
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

/** Fetches the screens of a Studio release; returns their index, or null when it has none. */
export async function guideScreens({
  tag,
  target,
  fetchImpl = globalThis.fetch,
  strict = Boolean(process.env.CI),
  token = process.env.DONKA_SOURCES_TOKEN,
}) {
  await rm(target, { recursive: true, force: true });
  if (!tag) return null;
  let response;
  try {
    response = await download(tag, fetchImpl, token);
  } catch (error) {
    if (strict) throw new Error(`Cannot download the guide screens of ${tag}`, { cause: error });
    console.warn(`The guide screens of ${tag} could not be downloaded; the guides show no pictures.`);
    return null;
  }
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`The guide screens of ${tag} answered ${response.status}`);
  const work = await mkdtemp(path.join(tmpdir(), 'guide-screens-download-'));
  try {
    const archive = path.join(work, 'guide-screens.tar.gz');
    await writeFile(archive, Buffer.from(await response.arrayBuffer()));
    return await unpack(archive, target);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

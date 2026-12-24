import releaseManifest from '@/release-manifest.json';
import type { Locale } from './messages';

export interface DocsVersion {
  id: string;
  label: Record<Locale, string>;
  releasedAt: string | null;
}

export const versions: DocsVersion[] = releaseManifest.versions;

/** The version this build publishes, set by next.config.mjs. */
export const currentId = process.env.DONKA_DOCS_VERSION ?? releaseManifest.current;
/** Where this build sits on the site: '' for the current version, /v/<id> for the others. */
export const basePath = process.env.DONKA_DOCS_BASE_PATH ?? '';

export const version: DocsVersion = (() => {
  const found = versions.find((entry) => entry.id === currentId);
  if (!found) throw new Error(`Unknown documentation version: ${currentId}`);
  return found;
})();

/** The home page of a version, in a language; a plain path, outside this build's base path. */
export function versionHome(id: string, lang: Locale): string {
  return id === releaseManifest.current ? `/${lang}/` : `/v/${id}/${lang}/`;
}

/** A file this build exports (public/ or out/), with the base path a plain link needs. */
export function asset(pathname: string): string {
  return `${basePath}${pathname}`;
}

/**
 * Whether a page whose frontmatter says `since` belongs in this build. The manifest lists versions
 * newest first, so a page is in every version from `since` up; a page without `since` is in all.
 */
export function availableIn(since: string | undefined, current: string = currentId): boolean {
  if (!since) return true;
  const ids = versions.map((entry) => entry.id);
  const first = ids.indexOf(since);
  if (first === -1) throw new Error(`Unknown documentation version in a page's since: ${since}`);
  return ids.indexOf(current) <= first;
}

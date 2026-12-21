import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

type ScreensIndex = { locales: string[]; guides: Record<string, number> };

let index: ScreensIndex | null | undefined;

/** The screens the pinned Studio release carries, put in public/guides by assemble-sources. */
function screens(): ScreensIndex | null {
  if (index === undefined) {
    const file = path.join(process.cwd(), 'public', 'guides', 'index.json');
    index = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as ScreensIndex) : null;
  }
  return index;
}

/**
 * A guide step's picture, taken by Studio's live journeys at the release this version documents.
 * Nothing is shown when that release has no picture for the step.
 */
export function GuideScreen({
  guide,
  step,
  lang,
  alt,
}: {
  guide: string;
  step: number;
  lang: 'en' | 'fr';
  alt: string;
}) {
  const found = screens();
  if (!found || !found.locales.includes(lang) || (found.guides[guide] ?? 0) < step) return null;
  const src = `${process.env.DONKA_DOCS_BASE_PATH ?? ''}/guides/${lang}/${guide}-${step}.png`;
  return (
    <figure className="my-4">
      {/* A static export: the picture is served as taken, scaled to the page's width. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={1440} height={1000} loading="lazy" className="h-auto w-full rounded-lg border" />
    </figure>
  );
}

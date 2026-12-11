import { messages, type Locale } from '@/lib/messages';
import { version, versionHome, versions } from '@/lib/version';

/**
 * Lists every documentation version. Plain links: each version is its own static export, so
 * moving between them is a full page load, and the menu works without JavaScript.
 */
export function VersionMenu({ lang }: { lang: Locale }) {
  return (
    <details className="version-menu">
      <summary>
        <span className="sr-only">{messages[lang].version}: </span>
        {version.label[lang]}
      </summary>
      <ul>
        {versions.map((entry) => (
          <li key={entry.id}>
            <a href={versionHome(entry.id, lang)} aria-current={entry.id === version.id ? 'page' : undefined}>
              {entry.label[lang]}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

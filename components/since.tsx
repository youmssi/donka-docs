import type { ReactNode } from 'react';
import { availableIn } from '@/lib/version';

/** Shows its content only in the documentation versions from `version` on (a page's `since`). */
export function Since({ version, children }: { version: string; children: ReactNode }) {
  return availableIn(version) ? <>{children}</> : null;
}

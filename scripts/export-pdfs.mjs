import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readManifest, selectVersion } from './docs-version.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version, basePath } = selectVersion(await readManifest());
// The site being exported: `out` for one version, or the assembled site where this version sits
// under its base path (scripts/build-site.mjs).
const site = path.resolve(root, process.env.DONKA_DOCS_SITE_DIR ?? 'out');

const port = 4177;
const server = spawn(
  process.execPath,
  [path.join(root, 'node_modules/serve/build/main.js'), site, '--listen', `tcp://127.0.0.1:${port}`, '--no-clipboard'],
  { cwd: root, stdio: 'ignore' },
);
let browser;
try {
  const baseUrl = `http://127.0.0.1:${port}${basePath}`;
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}/en/print/`);
      ready = response.ok;
      if (ready) break;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!ready) throw new Error('The static documentation export did not start for PDF generation.');

  browser = await chromium.launch({ headless: true });
  const output = path.join(site, `.${basePath}`, 'pdf');
  await mkdir(output, { recursive: true });
  for (const locale of ['en', 'fr']) {
    const page = await browser.newPage({ locale, colorScheme: 'light' });
    await page.goto(`${baseUrl}/${locale}/print/`, { waitUntil: 'networkidle' });
    const file = path.join(output, `donka-${version.id}-${locale}.pdf`);
    await page.pdf({ path: file, format: 'A4', printBackground: true, preferCSSPageSize: true });
    const result = await stat(file);
    if (result.size < 1000) throw new Error(`Generated PDF is unexpectedly small: ${file}`);
    await page.close();
  }
} finally {
  await browser?.close();
  server.kill();
}

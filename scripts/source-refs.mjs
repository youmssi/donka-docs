import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectVersion } from './docs-version.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(await readFile(path.join(root, 'content-sources.json'), 'utf8'));
const releases = JSON.parse(await readFile(path.join(root, 'release-manifest.json'), 'utf8'));
const { version: selected } = selectVersion(releases);
const expected = new Map([
  ['studio', 'studio'],
  ['runtime', 'donka-runtime'],
  ['cli', 'donka-cli'],
]);
const refs = {};
for (const [key, directory] of expected) {
  const repository = manifest.repositories[key];
  const product = selected.repositories?.[key];
  const validRef = product?.tag === null ? /^[a-f0-9]{40}$/.test(product.ref) : product?.ref === product?.tag;
  if (!repository || repository.directory !== directory || !validRef) {
    throw new Error(`Missing or invalid pinned checkout for ${key}`);
  }
  refs[key] = product.ref;
}

const outputFile = process.env.GITHUB_OUTPUT;
if (outputFile) {
  await writeFile(
    outputFile,
    `version=${selected.id}\n${Object.entries(refs)
      .map(([key, ref]) => `${key}=${ref}`)
      .join('\n')}\n`,
    { flag: 'a' },
  );
} else {
  process.stdout.write(`${JSON.stringify(refs, null, 2)}\n`);
}

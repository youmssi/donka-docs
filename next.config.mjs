import { createMDX } from 'fumadocs-mdx/next';
import { readManifest, selectVersion } from './scripts/docs-version.mjs';

const withMDX = createMDX();
// The version this build publishes (DONKA_DOCS_VERSION, or the current one) and where it sits.
const { version, basePath } = selectVersion(await readManifest());

/** @type {import('next').NextConfig} */
const config = {
  output: 'export',
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  ...(basePath ? { basePath } : {}),
  env: { DONKA_DOCS_VERSION: version.id, DONKA_DOCS_BASE_PATH: basePath },
};

export default withMDX(config);

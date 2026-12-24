import { loader } from 'fumadocs-core/source';
import { docsRoute } from './shared';
import { i18n } from './i18n';
import { defineDocs } from 'fumadocs-mdx/macro';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';
import { availableIn } from './version';

const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    // `since`: the first documentation version that has the page (a feature added after a
    // release is documented from the development version on, and hidden from older versions).
    schema: pageSchema.extend({ since: pageSchema.shape.description }),
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    schema: metaSchema,
  },
});

export const source = loader({
  baseUrl: docsRoute,
  i18n,
  source: (() => {
    const all = docs.toFumadocsSource();
    return { ...all, files: all.files.filter((file) => file.type !== 'page' || availableIn(file.data.since)) };
  })(),
  plugins: [],
});

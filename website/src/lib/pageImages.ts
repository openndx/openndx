/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The local images a Markdown page shows. scripts/generate-versions.ts exports
// them with a released version's pages, since Docusaurus bundles a page's
// images from beside it.

import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import {unified} from 'unified';
import {visit} from 'unist-util-visit';
import {resolveLink} from './links.ts';

/**
 * The repository paths of the images a page at `pagePath` shows from the
 * repository, whether written inline, ![alt](diagram.svg), or by reference,
 * ![alt][id] with [id]: diagram.svg.
 */
export function localImagesOf(markdown: string, pagePath: string): string[] {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown);
  const definitions = new Map<string, string>();
  visit(tree, 'definition', (definition) => {
    definitions.set(definition.identifier, definition.url);
  });
  const urls: string[] = [];
  visit(tree, (node) => {
    if (node.type === 'image') {
      urls.push(node.url);
    } else if (node.type === 'imageReference' && definitions.has(node.identifier)) {
      urls.push(definitions.get(node.identifier)!);
    }
  });
  const images = urls.flatMap((url) => {
    const link = resolveLink(url, pagePath);
    return link.kind === 'repo' ? [link.path] : [];
  });
  return [...new Set(images)];
}

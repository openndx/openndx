/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The site's components that a docs page can show. A page names one with a
// marker comment, which GitHub doesn't show:
//
//   <!-- docs-site: field-access-explorer ../../internal/pdp/decision/testdata/decide.golden.json -->
//
// ../remark/siteComponents.ts puts the component in the marker's place, with
// the contents of the file the marker names, a path relative to the page as an
// image's is. scripts/generate-versions.ts exports those files with a
// release's pages, so each version's page shows its own release's file.

import remarkParse from 'remark-parse';
import {unified} from 'unified';
import {visit} from 'unist-util-visit';
import {resolveLink, unresolvedLink} from './links.ts';

/**
 * The names a marker can use, and the React component each shows. A Map,
 * because looking up a marker's name in an object would also find the
 * properties every object inherits, such as `toString`.
 */
export const SITE_COMPONENTS: ReadonlyMap<string, string> = new Map([
  ['api-reference', 'ApiReference'],
  ['field-access-explorer', 'FieldAccessExplorer'],
]);

export interface Marker {
  /** The React component's name. */
  component: string;
  /** The repository path of the file the marker names. */
  file: string;
}

/**
 * The marker an HTML comment of the page at `pagePath` holds, or undefined if
 * it's another comment. A marker in the wrong form, with an unknown name, or
 * naming no file of the repository, fails the build.
 */
export function markerOf(html: string, pagePath: string): Marker | undefined {
  const comment = html.trim();
  if (!/^<!--\s*docs-site:/.test(comment)) {
    return undefined;
  }
  const match = /^<!--\s*docs-site:\s*(\S+)\s+(\S+)\s*-->$/.exec(comment);
  if (!match) {
    throw new Error(`${pagePath}: the marker "${comment}" isn't in the form <!-- docs-site: <name> <file> -->.`);
  }
  const [, name, url] = match;
  const component = SITE_COMPONENTS.get(name);
  if (component === undefined) {
    throw new Error(`${pagePath}: the marker names "${name}", which isn't one of ${[...SITE_COMPONENTS.keys()].join(', ')}.`);
  }
  const link = resolveLink(url, pagePath);
  switch (link.kind) {
    case 'repo':
      return {component, file: link.path};
    case 'rooted':
    case 'outside':
    case 'malformed':
      throw unresolvedLink(pagePath, url, link.kind);
    default:
      throw new Error(`${pagePath}: the marker's "${url}" isn't a file of the repository.`);
  }
}

/** The repository paths of the files the markers of the page at `pagePath` name. */
export function markerFilesOf(markdown: string, pagePath: string): string[] {
  const tree = unified().use(remarkParse).parse(markdown);
  const files: string[] = [];
  visit(tree, 'html', (node) => {
    const marker = markerOf(node.value, pagePath);
    if (marker) {
      files.push(marker.file);
    }
  });
  return [...new Set(files)];
}

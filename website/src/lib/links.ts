/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// Reads the links of the repository's Markdown files: a reference-style link's
// definition, and the file a link names, resolved as GitHub does, relative to
// the file the link is in. The docs index (docsIndex.ts), the link rewriter
// (../remark/repoLinks.ts) and the image export (pageImages.ts) read every link
// through it, so they agree on what each link names.

import path from 'node:path';
import type {Definition, Root} from 'mdast';
import {visit} from 'unist-util-visit';

/**
 * Where a link points:
 * - `repo`: a file or folder of the repository. `path` is its repository path,
 *   decoded, and '' for the repository root. `query` keeps its `?` and `hash`
 *   drops its `#`.
 * - `self`: the file the link is in, as with `#usage`.
 * - `external`: an absolute URL, such as `https://…` or `mailto:…`, or a
 *   protocol-relative one, `//…`.
 * - `rooted`: a path from the repository root, `/…`.
 * - `outside`: a path that climbs out of the repository.
 * - `malformed`: a path with a `%` escape that doesn't decode.
 */
export type LinkTarget =
  | {kind: 'repo'; path: string; query: string; hash: string}
  | {kind: 'self'; query: string; hash: string}
  | {kind: 'external'}
  | {kind: 'rooted'}
  | {kind: 'outside'}
  | {kind: 'malformed'};

/**
 * The definitions of a Markdown tree, by identifier, for its reference-style
 * links and images, [text][id] and ![alt][id]. Where an identifier is defined
 * more than once, the first definition counts, as in CommonMark.
 */
export function definitionsOf(tree: Root): Map<string, Definition> {
  const definitions = new Map<string, Definition>();
  visit(tree, 'definition', (definition) => {
    if (!definitions.has(definition.identifier)) {
      definitions.set(definition.identifier, definition);
    }
  });
  return definitions;
}

/** Whether a link target is an absolute URL, such as `https://…` or `mailto:…`, or a protocol-relative one. */
export function isExternal(url: string): boolean {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url);
}

/** Where the link `url`, written in the repository file at `fromPath`, points. */
export function resolveLink(url: string, fromPath: string): LinkTarget {
  if (isExternal(url)) {
    return {kind: 'external'};
  }
  const [, rawPath, query, fragment] = /^([^?#]*)([^#]*)(.*)$/s.exec(url)!;
  const hash = fragment.slice(1);
  if (rawPath === '') {
    return {kind: 'self', query, hash};
  }
  if (rawPath.startsWith('/')) {
    return {kind: 'rooted'};
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return {kind: 'malformed'};
  }
  const target = path.posix.normalize(path.posix.join(path.posix.dirname(fromPath), decoded));
  if (target === '..' || target.startsWith('../')) {
    return {kind: 'outside'};
  }
  // A link to a folder may end with a slash.
  const repoPath = target.replace(/\/$/, '');
  return {kind: 'repo', path: repoPath === '.' ? '' : repoPath, query, hash};
}

/** The query and fragment of a resolved link, as they go after its URL. */
export function suffixOf(link: {query: string; hash: string}): string {
  return link.hash ? `${link.query}#${link.hash}` : link.query;
}

/** The error for a link that names no file of the repository. */
export function unresolvedLink(fromPath: string, url: string, kind: 'rooted' | 'outside' | 'malformed'): Error {
  const why = {
    rooted: 'starts at the repository root; make it relative to the file, as GitHub resolves it',
    outside: 'leaves the repository',
    malformed: "has a % escape that doesn't decode",
  }[kind];
  return new Error(`${fromPath}: the link "${url}" ${why}.`);
}

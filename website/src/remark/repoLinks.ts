/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// Points the docs' links to repository files that aren't pages of the site,
// such as a config.example.yaml, a Go package or a folder, at GitHub, at the
// ref of the page's version. A link to a page of the same version is left for
// Docusaurus to resolve, and a link to a file that doesn't exist is left as it
// is, so the build fails on it.
//
// It runs before Docusaurus's own link handling, which would otherwise copy
// a linked file into the site as an asset.

import type {Definition, Root} from 'mdast';
import {visit} from 'unist-util-visit';
import {resolveLink, suffixOf, unresolvedLink} from '../lib/links.ts';
import {githubUrl} from '../lib/site.ts';
import {locateDoc} from '../lib/versions.ts';
import type {DocsVersion} from '../lib/versions.ts';

type LinkVersion = Pick<DocsVersion, 'ref' | 'pages' | 'tree'>;

export default function repoLinks() {
  return (tree: Root, file: {path?: string}): void => {
    const doc = file.path ? locateDoc(file.path) : undefined;
    if (doc) {
      rewriteLinks(tree, doc.repoPath, doc.version);
    }
  };
}

/**
 * Rewrites the links of the Markdown file at `fromPath`, and their
 * definitions. Images are left for Docusaurus to bundle with the page. It
 * bundles only images written inline, ![alt](file), so a reference-style image,
 * ![alt][id], is first turned into one.
 */
export function rewriteLinks(tree: Root, fromPath: string, version: LinkVersion): void {
  const definitions = new Map<string, Definition>();
  visit(tree, 'definition', (definition) => {
    definitions.set(definition.identifier, definition);
  });
  visit(tree, 'imageReference', (image, index, parent) => {
    const definition = definitions.get(image.identifier);
    if (definition && parent && index !== undefined) {
      parent.children[index] = {
        type: 'image',
        url: definition.url,
        title: definition.title,
        alt: image.alt,
        position: image.position,
      };
    }
  });
  visit(tree, (node) => {
    if (node.type === 'link' || node.type === 'definition') {
      node.url = rewriteLink(node.url, fromPath, version);
    }
  });
}

/** The URL a link in the Markdown file at `fromPath` should have on the site. */
export function rewriteLink(url: string, fromPath: string, version: LinkVersion): string {
  const link = resolveLink(url, fromPath);
  if (link.kind === 'rooted') {
    // Docusaurus would resolve it against main's files, whatever the version.
    throw unresolvedLink(fromPath, url, link.kind);
  }
  // A link within the page, an absolute URL, a link to a page of the version
  // and a link that names no file are Docusaurus's to resolve.
  if (link.kind !== 'repo' || version.pages.has(link.path)) {
    return url;
  }
  const {files, dirs} = version.tree();
  if (files.has(link.path)) {
    return githubUrl(version.ref, link.path) + suffixOf(link);
  }
  if (link.path === '' || dirs.has(link.path)) {
    return githubUrl(version.ref, link.path, 'tree') + suffixOf(link);
  }
  return url;
}

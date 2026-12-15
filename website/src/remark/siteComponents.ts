/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// Puts the site's components in the place of a docs page's markers
// (../lib/siteComponents.ts). Each gets the contents of the file its marker
// names, read from the page's own version, as its `data`. The components are
// registered in ../theme/MDXComponents.tsx.

import fs from 'node:fs';
import path from 'node:path';
import type {Root} from 'mdast';
import type {MdxJsxFlowElement} from 'mdast-util-mdx-jsx';
import {visit} from 'unist-util-visit';
import {markerOf} from '../lib/siteComponents.ts';
import {locateDoc} from '../lib/versions.ts';

export default function siteComponents() {
  return (tree: Root, file: {path?: string}): void => {
    const doc = file.path ? locateDoc(file.path) : undefined;
    if (doc) {
      placeComponents(tree, doc.repoPath, doc.version.dir);
    }
  };
}

/**
 * Replaces each marker of the page at `pagePath` with its component, reading
 * the file it names from `dir`, the folder of the page's version. A missing
 * file fails the build.
 */
export function placeComponents(tree: Root, pagePath: string, dir: string): void {
  visit(tree, 'html', (node, index, parent) => {
    const marker = markerOf(node.value, pagePath);
    if (!marker || !parent || index === undefined) {
      return;
    }
    const file = path.join(dir, marker.file);
    if (!fs.existsSync(file)) {
      throw new Error(`${pagePath}: the marker names ${marker.file}, which doesn't exist.`);
    }
    const element: MdxJsxFlowElement = {
      type: 'mdxJsxFlowElement',
      name: marker.component,
      attributes: [{type: 'mdxJsxAttribute', name: 'data', value: fs.readFileSync(file, 'utf8')}],
      children: [],
      position: node.position,
    };
    parent.children[index] = element;
  });
}

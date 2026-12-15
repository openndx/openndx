/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The repository files a docs version shows. The Docs Site workflow deploys a
// push to main only if it changes one of main's, or the site itself, so the
// list holds everything a page takes from the repository.

import {pagesOf} from './docsIndex.ts';
import type {DocsIndex} from './docsIndex.ts';
import {localImagesOf} from './pageImages.ts';
import {markerFilesOf} from './siteComponents.ts';

/**
 * The repository paths of the files a version with this index shows, sorted:
 * its pages, the images they show, and the files their markers name. `read`
 * gives a page's Markdown.
 */
export function shownFilesOf(index: DocsIndex, read: (repoPath: string) => string): string[] {
  const files = new Set<string>();
  for (const page of pagesOf(index)) {
    const markdown = read(page);
    files.add(page);
    for (const file of [...localImagesOf(markdown, page), ...markerFilesOf(markdown, page)]) {
      files.add(file);
    }
  }
  return [...files].sort();
}

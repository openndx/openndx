/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The repository files a docs version shows. The Docs Site workflow deploys a
// push to main only if it changes one of main's, or the site itself, Docs CI
// checks a pull request that changes one, and scripts/generate-versions.ts
// exports a release's, so the list holds everything a page takes from the
// repository.

import {pagesOf} from './docsIndex.ts';
import type {DocsIndex} from './docsIndex.ts';
import {localImagesOf} from './pageImages.ts';
import {markerFilesOf} from './siteComponents.ts';

/** A file a docs version shows, and why, for an error that names it. */
export interface ShownFile {
  path: string;
  why: string;
}

/**
 * The files a version with this index shows, each once, sorted by path: its
 * pages, the images they show, and the files their markers name. `read` gives
 * a page's Markdown. A file shown for more than one reason keeps the first.
 */
export function shownFilesOf(index: DocsIndex, read: (repoPath: string) => string): ShownFile[] {
  const files = new Map<string, string>();
  const add = (repoPath: string, why: string): void => {
    if (!files.has(repoPath)) {
      files.set(repoPath, why);
    }
  };
  for (const page of pagesOf(index)) {
    add(page, 'A page of the site');
    const markdown = read(page);
    for (const image of localImagesOf(markdown, page)) {
      add(image, `An image ${page} shows`);
    }
    for (const file of markerFilesOf(markdown, page)) {
      add(file, `A file a marker on ${page} names`);
    }
  }
  return [...files.keys()].sort().map((repoPath) => ({path: repoPath, why: files.get(repoPath)!}));
}

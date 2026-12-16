/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// Paths and URLs the site's config, plugins and version script share. The
// docs are the repository's own Markdown files, read where they are: a page's
// URL comes from its path in the repository.

import path from 'node:path';
import {fileURLToPath} from 'node:url';

// The GitHub repository. GitHub Pages serves the site at
// https://<ORGANIZATION>.github.io/<PROJECT>/.
export const ORGANIZATION = 'openndx';
export const PROJECT = 'openndx';
export const REPOSITORY = `${ORGANIZATION}/${PROJECT}`;
export const REPOSITORY_URL = `https://github.com/${REPOSITORY}`;

/** The website/ folder. */
export const SITE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** The repository root, where the current docs are read from. */
export const REPO_ROOT = path.dirname(SITE_DIR);

/** The documentation index. It decides which files are pages, and the sidebar. */
export const INDEX_PATH = 'docs/README.md';

/** The project's README: each version's overview page, at `/overview/`. */
export const OVERVIEW_PATH = 'README.md';

/**
 * The column of the index's tables that links each service's API page. Those
 * pages make up the APIs tab's sidebar.
 */
export const API_COLUMN = 'HTTP API';

/**
 * The index's section that makes up the Community tab: its sidebar, and the
 * cards of its landing page, at COMMUNITY_SLUG under the version's base path.
 */
export const COMMUNITY_SECTION = 'Community';
export const COMMUNITY_SLUG = '/community';

// What scripts/generate-versions.ts writes. Docusaurus reads the first three.
export const VERSIONED_DOCS_DIR = path.join(SITE_DIR, 'versioned_docs');
export const VERSIONED_SIDEBARS_DIR = path.join(SITE_DIR, 'versioned_sidebars');
export const VERSIONS_FILE = path.join(SITE_DIR, 'versions.json');
export const VERSIONS_META_DIR = path.join(SITE_DIR, '.versions');
/** What scripts/generate-versions.ts records about the released versions. */
export const VERSIONS_META_FILE = path.join(VERSIONS_META_DIR, 'meta.json');

/**
 * The slug of the page for a Markdown file: its repository path, lowercased,
 * without the extension, and with every character but a letter, a digit, `.`
 * and `-` turned into `-`, so a URL reads it as plain path. A README is its
 * folder's page. `cmd/ce/CONSENT_LIFECYCLE.md` becomes
 * `/cmd/ce/consent-lifecycle`, and `cmd/ce/README.md` becomes `/cmd/ce`. The
 * project's README is `/overview`, since the site's home page is its own.
 */
export function slugOf(repoPath: string): string {
  if (repoPath === OVERVIEW_PATH) {
    return '/overview';
  }
  const parts = repoPath.replace(/\.mdx?$/i, '').split('/');
  if (parts.at(-1)?.toLowerCase() === 'readme') {
    parts.pop();
  }
  return `/${parts.map((part) => part.toLowerCase().replace(/[^a-z0-9.-]/g, '-')).join('/')}`;
}

/** The URL path of a page, under its version's base path, with the trailing slash. */
export function pagePathOf(base: string, repoPath: string): string {
  return `${base}${slugOf(repoPath)}/`;
}

/**
 * The GitHub URL of a file or folder at a ref, or of GitHub's editor for a file
 * (`edit`). Each part of the path is escaped, so a `#` or `?` in a name stays
 * in the path.
 */
export function githubUrl(ref: string, repoPath: string, kind: 'blob' | 'tree' | 'edit' = 'blob'): string {
  return `${REPOSITORY_URL}/${kind}/${ref}/${repoPath.split('/').map(encodeURIComponent).join('/')}`;
}

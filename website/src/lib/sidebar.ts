/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// Builds a docs version's sidebars from its documentation index. The docs
// sidebar has the overview, then a category per section of the index, and a
// sub-category per row of its tables. The APIs tab's sidebar has each API page
// the index links, and the Community tab's has the index's Community section.
// sidebars.ts builds main's; scripts/generate-versions.ts writes each released
// version's as JSON.

import {apiPagesOf, communitySectionOf, urlOf} from './docsIndex.ts';
import type {IndexLink, IndexSection, IndexUrls} from './docsIndex.ts';
import {COMMUNITY_SLUG, OVERVIEW_PATH} from './site.ts';

/**
 * What a sidebar item passes its card on a category's landing page: the
 * description the index gives the item (src/theme/DocCardList). A type, not an
 * interface, so it fits Docusaurus's customProps, an object of any keys.
 */
export type CardProps = {description: string};

/** A sidebar item, as a versioned sidebar's JSON holds it. */
export type SidebarItem =
  | {type: 'doc'; id: string; label: string; key: string; customProps?: CardProps}
  | {type: 'link'; href: string; label: string; key: string; customProps?: CardProps}
  | {type: 'category'; label: string; key: string; collapsed: boolean; link?: GeneratedIndex; items: SidebarItem[]};

/** A category's landing page, which shows a card per item of the category. */
export interface GeneratedIndex {
  type: 'generated-index';
  /** Its path under the version's base path. */
  slug: string;
  title: string;
  description?: string;
}

/**
 * Makes a sidebar's item keys. A key is unique in the sidebar, even where a
 * label repeats, as the table's column names do.
 */
function keyMaker(): (...labels: string[]) => string {
  const keys = new Set<string>();
  return (...labels) => {
    const base = labels.map((label) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')).join('/');
    let key = base;
    for (let n = 2; keys.has(key); n++) {
      key = `${base}-${n}`;
    }
    keys.add(key);
    return key;
  };
}

/**
 * A section's items. A link to a page is a doc item. A link to a part of a
 * page is a link item to the page's URL in this version, and so is a link to a
 * file that isn't a page, such as an `openapi.yaml`, which opens on GitHub. A
 * table row is a category with an item per column.
 */
function sectionItems(section: IndexSection, urls: IndexUrls, keyOf: (...labels: string[]) => string): SidebarItem[] {
  const item = (link: IndexLink, label: string, key: string, description?: string): SidebarItem => {
    const customProps = description ? {customProps: {description}} : {};
    return urls.pages.has(link.target) && !link.query && !link.hash
      ? {type: 'doc', id: docIdOf(link.target), label, key, ...customProps}
      : {type: 'link', href: urlOf(link, urls), label, key, ...customProps};
  };
  return section.entries.map((entry): SidebarItem => {
    if (entry.kind === 'link') {
      return item(entry.link, entry.link.label, keyOf(section.title, entry.link.label), entry.description);
    }
    return {
      type: 'category',
      label: entry.label,
      key: keyOf(section.title, entry.label),
      collapsed: true,
      items: entry.cells.map((cell) => item(cell.link, cell.column, keyOf(section.title, entry.label, cell.column))),
    };
  });
}

/** The docs sidebar: the overview, then a category per section. */
export function buildSidebar(sections: IndexSection[], urls: IndexUrls): SidebarItem[] {
  const keyOf = keyMaker();
  return [
    {type: 'doc', id: docIdOf(OVERVIEW_PATH), label: 'Overview', key: keyOf('overview')},
    ...sections.map((section): SidebarItem => ({type: 'category', label: section.title, key: keyOf(section.title), collapsed: false, items: sectionItems(section, urls, keyOf)})),
  ];
}

/**
 * The Community tab's sidebar: one category, the section, whose landing page
 * shows a card per entry, with the section's lead paragraph above them.
 */
function communitySidebar(section: IndexSection, urls: IndexUrls): SidebarItem[] {
  const keyOf = keyMaker();
  const link: GeneratedIndex = {type: 'generated-index', slug: COMMUNITY_SLUG, title: section.title, ...(section.intro ? {description: section.intro} : {})};
  return [{type: 'category', label: section.title, key: keyOf(section.title), collapsed: false, link, items: sectionItems(section, urls, keyOf)}];
}

/**
 * A version's sidebars: `docs`; `apis`, the APIs tab's, with a doc item per
 * API page the index links; and `community`, the Community tab's, which the
 * docs sidebar leaves out. A version whose index links no API page has no
 * `apis`, and one with no Community section has no `community`.
 */
export function buildSidebars(sections: IndexSection[], urls: IndexUrls): Record<string, SidebarItem[]> {
  const apis = apiPagesOf(sections).map(({label, page}): SidebarItem => ({type: 'doc', id: docIdOf(page), label, key: docIdOf(page)}));
  const community = communitySectionOf(sections);
  return {
    docs: buildSidebar(
      sections.filter((section) => section !== community),
      urls,
    ),
    ...(apis.length > 0 ? {apis} : {}),
    ...(community ? {community: communitySidebar(community, urls)} : {}),
  };
}

/** The Docusaurus doc id of a page: its repository path without the extension. */
export function docIdOf(repoPath: string): string {
  return repoPath.replace(/\.mdx?$/i, '');
}

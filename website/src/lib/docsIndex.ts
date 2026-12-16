/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// Reads the documentation index, docs/README.md. Every Markdown file it links
// is a page of the site, and its sections are the sidebars (sidebar.ts) and
// the home page's cards (home.ts): listing a doc in the index is what puts it
// on the site.

import type {ListItem, Nodes} from 'mdast';
import {toString} from 'mdast-util-to-string';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import {unified} from 'unified';
import {visit} from 'unist-util-visit';
import {definitionsOf, resolveLink, suffixOf, unresolvedLink} from './links.ts';
import {API_COLUMN, COMMUNITY_SECTION, INDEX_PATH, OVERVIEW_PATH} from './site.ts';

/** A link in the index. */
export interface IndexLink {
  label: string;
  /** The target's repository path, or an absolute URL when `external` is set. */
  target: string;
  /** The query with its `?`, or ''. */
  query: string;
  /** The fragment without `#`, or ''. */
  hash: string;
  /** Set when the link is an absolute URL, which a decoded path never is, whatever it looks like. */
  external?: true;
}

/** A row of a table in the index: its first cell, and a link from each other cell. */
export interface IndexRow {
  label: string;
  cells: {column: string; link: IndexLink}[];
}

/**
 * A list item's first link. A card shows the item's description, which is the
 * text after the link in an item written "[Label](target): description".
 */
export interface IndexItem {
  link: IndexLink;
  description?: string;
}

export interface IndexSection {
  title: string;
  /** The paragraph right after the heading, as plain text. */
  intro?: string;
  /** The first link of each list item, and the rows of each table, in order. */
  entries: (({kind: 'link'} & IndexItem) | ({kind: 'row'} & IndexRow))[];
}

export interface DocsIndex {
  /** The `##` sections. */
  sections: IndexSection[];
  /** Every link in the index, in order, wherever it is. */
  links: IndexLink[];
}

/** How a version turns the index's links into URLs. */
export interface IndexUrls {
  pages: Set<string>;
  /** The URL path of a page in the version, such as `/next/cmd/oe/`. */
  pagePath(repoPath: string): string;
  /** The GitHub URL of a file at the version's ref. */
  githubUrl(repoPath: string): string;
}

export function parseDocsIndex(markdown: string): DocsIndex {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown);
  // A reference-style link, [text][id], takes its URL from the definition
  // [id]: url, wherever that is in the index.
  const definitions = definitionsOf(tree);
  const linkOf = (node: Nodes): IndexLink | undefined => {
    if (node.type === 'link') {
      return indexLink(node.url, toString(node));
    }
    if (node.type === 'linkReference') {
      const definition = definitions.get(node.identifier);
      return definition && indexLink(definition.url, toString(node));
    }
    return undefined;
  };
  const firstLink = (node: Nodes): IndexLink | undefined => {
    const link = linkOf(node);
    if (link || !('children' in node)) {
      return link;
    }
    for (const child of node.children) {
      const found = firstLink(child);
      if (found) {
        return found;
      }
    }
    return undefined;
  };

  const links: IndexLink[] = [];
  visit(tree, (node) => {
    const link = linkOf(node);
    if (link) {
      links.push(link);
    }
  });

  const sections: IndexSection[] = [];
  let section: IndexSection | undefined;
  for (const node of tree.children) {
    if (node.type === 'heading' && node.depth === 2) {
      section = {title: toString(node), entries: []};
      sections.push(section);
    } else if (section && node.type === 'paragraph' && section.intro === undefined && section.entries.length === 0) {
      section.intro = oneLine(toString(node));
    } else if (section && node.type === 'list') {
      for (const item of node.children) {
        const link = firstLink(item);
        if (link) {
          const description = descriptionOf(item);
          section.entries.push({kind: 'link', link, ...(description ? {description} : {})});
        }
      }
    } else if (section && node.type === 'table') {
      const [header, ...rows] = node.children;
      const columns = header.children.map((cell) => toString(cell));
      for (const row of rows) {
        const cells = row.children.slice(1).flatMap((cell, i) => {
          const link = firstLink(cell);
          return link ? [{column: columns[i + 1], link}] : [];
        });
        section.entries.push({kind: 'row', label: toString(row.children[0]), cells});
      }
    }
  }
  return {sections, links};
}

/**
 * A list item's description: the text after its link, when the item opens with
 * the link and a colon follows it. A card shows it on its own, so it starts
 * with a capital letter, unless it starts with code.
 */
function descriptionOf(item: ListItem): string | undefined {
  const [paragraph] = item.children;
  if (paragraph?.type !== 'paragraph') {
    return undefined;
  }
  const [link, colon, ...rest] = paragraph.children;
  if ((link?.type !== 'link' && link?.type !== 'linkReference') || colon?.type !== 'text' || !colon.value.startsWith(':')) {
    return undefined;
  }
  const lead = colon.value.slice(1).trimStart();
  const text = oneLine(lead + rest.map((node) => toString(node)).join(''));
  if (!text) {
    return undefined;
  }
  return /^\p{Ll}/u.test(lead) ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/** Text with each run of whitespace, a line break included, as one space. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Whether a link is to a Markdown file of the repository, which the site makes a page. */
function isPageLink(link: IndexLink): boolean {
  return !link.external && /\.mdx?$/i.test(link.target);
}

/** The site's pages: the overview, the index, and every Markdown file the index links. */
export function pagesOf(index: DocsIndex): Set<string> {
  const pages = new Set([OVERVIEW_PATH, INDEX_PATH]);
  for (const link of index.links) {
    if (isPageLink(link)) {
      pages.add(link.target);
    }
  }
  return pages;
}

/**
 * The API pages the index links: each table row's link in the API column to a
 * whole page, labelled with the row's first cell, in order.
 */
export function apiPagesOf(sections: IndexSection[]): {label: string; page: string}[] {
  return sections.flatMap((section) =>
    section.entries.flatMap((entry) => {
      const link = entry.kind === 'row' ? entry.cells.find((cell) => cell.column === API_COLUMN)?.link : undefined;
      return entry.kind === 'row' && link && isPageLink(link) && !link.query && !link.hash ? [{label: entry.label, page: link.target}] : [];
    }),
  );
}

/** The index's Community section, which makes up the Community tab, or undefined when it has none. */
export function communitySectionOf(sections: IndexSection[]): IndexSection | undefined {
  return sections.find((section) => section.title === COMMUNITY_SECTION);
}

/** The pages the Community section links whole, which show the Community tab's sidebar. */
export function communityPagesOf(sections: IndexSection[]): string[] {
  const section = communitySectionOf(sections);
  if (!section) {
    return [];
  }
  return section.entries
    .flatMap((entry) => (entry.kind === 'link' ? [entry.link] : entry.cells.map((cell) => cell.link)))
    .filter((link) => isPageLink(link) && !link.query && !link.hash)
    .map((link) => link.target);
}

/** The index's first link to a file, or to one of its sections, or undefined when it has none. */
export function linkTo(index: DocsIndex, {target, hash}: Pick<IndexLink, 'target' | 'hash'>): IndexLink | undefined {
  return index.links.find((link) => !link.external && link.target === target && link.hash === hash);
}

/** The URL of a link in a version: a page's URL there, an absolute URL, or the file on GitHub. */
export function urlOf(link: IndexLink, urls: IndexUrls): string {
  if (link.external) {
    return link.target;
  }
  const url = urls.pages.has(link.target) ? urls.pagePath(link.target) : urls.githubUrl(link.target);
  return url + suffixOf(link);
}

function indexLink(url: string, label: string): IndexLink {
  const link = resolveLink(url, INDEX_PATH);
  switch (link.kind) {
    case 'external':
      return {label, target: url, query: '', hash: '', external: true};
    case 'self':
      return {label, target: INDEX_PATH, query: link.query, hash: link.hash};
    case 'repo':
      return {label, target: link.path, query: link.query, hash: link.hash};
    default:
      throw unresolvedLink(INDEX_PATH, url, link.kind);
  }
}

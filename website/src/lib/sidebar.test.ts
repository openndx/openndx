/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import type {IndexSection} from './docsIndex.ts';
import {buildSidebar, buildSidebars, docIdOf} from './sidebar.ts';
import type {SidebarItem} from './sidebar.ts';
import {githubUrl, pagePathOf} from './site.ts';

const SECTIONS: IndexSection[] = [
  {
    title: 'Understand OpenNDX',
    entries: [
      {kind: 'link', link: {label: 'Architecture', target: 'docs/ARCHITECTURE.md', query: '', hash: ''}},
      {kind: 'link', link: {label: 'How a query is answered', target: 'cmd/oe/README.md', query: '', hash: 'how-it-works'}},
      {kind: 'link', link: {label: 'Agent guidance', target: 'AGENTS.md', query: '', hash: ''}},
    ],
  },
  {
    title: 'Reference',
    entries: [
      {
        kind: 'row',
        label: 'Orchestration Engine',
        cells: [
          {column: 'Overview', link: {label: 'README', target: 'cmd/oe/README.md', query: '', hash: ''}},
          {column: 'HTTP API', link: {label: 'openapi.yaml', target: 'cmd/oe/openapi.yaml', query: '', hash: ''}},
        ],
      },
      {
        kind: 'row',
        label: 'Policy Decision Point',
        cells: [
          {column: 'Overview', link: {label: 'README', target: 'cmd/pdp/README.md', query: '', hash: ''}},
          {column: 'Configuration', link: {label: 'Configuration', target: 'cmd/pdp/README.md', query: '', hash: 'configuration'}},
        ],
      },
      {kind: 'link', link: {label: 'Discussions', target: 'https://github.com/openndx/openndx/discussions', query: '', hash: '', external: true}},
    ],
  },
];

// AGENTS.md is listed by the index but, in this version, isn't a page.
const PAGES = new Set(['README.md', 'docs/README.md', 'docs/ARCHITECTURE.md', 'cmd/oe/README.md', 'cmd/pdp/README.md']);

function sidebarAt(base: string, ref: string): SidebarItem[] {
  return buildSidebar(SECTIONS, {
    pages: PAGES,
    pagePath: (repoPath) => pagePathOf(base, repoPath),
    githubUrl: (repoPath) => githubUrl(ref, repoPath),
  });
}

function keysOf(items: SidebarItem[]): string[] {
  return items.flatMap((item) => [item.key, ...(item.type === 'category' ? keysOf(item.items) : [])]);
}

describe('buildSidebar', () => {
  const [overview, understand, reference] = sidebarAt('/next', 'main');

  it('starts with the home page, then has a category per section', () => {
    assert.deepEqual(overview, {type: 'doc', id: 'README', label: 'Overview', key: 'overview'});
    assert.equal(understand.type === 'category' && understand.label, 'Understand OpenNDX');
    assert.equal(reference.type === 'category' && reference.label, 'Reference');
  });

  it('makes a page a doc item, a part of a page a link in this version, and anything else a GitHub link', () => {
    assert.ok(understand.type === 'category');
    assert.deepEqual(
      understand.items.map((item) => (item.type === 'doc' ? `doc ${item.id}` : item.type === 'link' ? `link ${item.href}` : item.type)),
      ['doc docs/ARCHITECTURE', 'link /next/cmd/oe/#how-it-works', 'link https://github.com/openndx/openndx/blob/main/AGENTS.md'],
    );
  });

  it("turns a table row into a category labelled by its first cell, with an item per column", () => {
    assert.ok(reference.type === 'category');
    const [engine, pdp, discussions] = reference.items;
    assert.ok(engine.type === 'category' && pdp.type === 'category');
    assert.equal(engine.label, 'Orchestration Engine');
    assert.deepEqual(
      engine.items.map((item) => [item.label, item.type === 'doc' ? item.id : item.type === 'link' ? item.href : '']),
      [
        ['Overview', 'cmd/oe/README'],
        ['HTTP API', 'https://github.com/openndx/openndx/blob/main/cmd/oe/openapi.yaml'],
      ],
    );
    assert.deepEqual(pdp.items[1], {type: 'link', href: '/next/cmd/pdp/#configuration', label: 'Configuration', key: 'reference/policy-decision-point/configuration'});
    assert.deepEqual(discussions, {type: 'link', href: 'https://github.com/openndx/openndx/discussions', label: 'Discussions', key: 'reference/discussions'});
  });

  it('links a page with a query in this version, since a doc item has no query', () => {
    const [, section] = buildSidebar(
      [{title: 'Guides', entries: [{kind: 'link', link: {label: 'Architecture', target: 'docs/ARCHITECTURE.md', query: '?view=all', hash: ''}}]}],
      {pages: PAGES, pagePath: (repoPath) => pagePathOf('/next', repoPath), githubUrl: (repoPath) => githubUrl('main', repoPath)},
    );
    assert.ok(section.type === 'category');
    assert.deepEqual(section.items[0], {type: 'link', href: '/next/docs/architecture/?view=all', label: 'Architecture', key: 'guides/architecture'});
  });

  it('gives every item a unique key, though labels repeat', () => {
    const keys = keysOf(sidebarAt('/next', 'main'));
    assert.equal(new Set(keys).size, keys.length);
  });

  it("links pages and files in the sidebar's own version", () => {
    const [, released] = sidebarAt('/0.8', 'v0.8.0');
    assert.ok(released.type === 'category');
    assert.deepEqual(
      released.items.slice(1).map((item) => item.type === 'link' && item.href),
      ['/0.8/cmd/oe/#how-it-works', 'https://github.com/openndx/openndx/blob/v0.8.0/AGENTS.md'],
    );
  });
});

describe('buildSidebars', () => {
  const urls = {pages: PAGES, pagePath: (repoPath: string) => pagePathOf('', repoPath), githubUrl: (repoPath: string) => githubUrl('main', repoPath)};

  it('adds the APIs sidebar, a doc item per API page the index links, labelled by its row', () => {
    const apiRow = (label: string, page: string) => ({kind: 'row' as const, label, cells: [{column: 'HTTP API', link: {label: 'API reference', target: page, query: '', hash: ''}}]});
    const sections: IndexSection[] = [{title: 'Reference', entries: [apiRow('Orchestration Engine', 'cmd/oe/API.md'), apiRow('Portal Backend', 'cmd/pb/API.md')]}];
    const sidebars = buildSidebars(sections, {...urls, pages: new Set([...PAGES, 'cmd/oe/API.md', 'cmd/pb/API.md'])});
    assert.deepEqual(Object.keys(sidebars), ['docs', 'apis']);
    assert.deepEqual(sidebars.apis, [
      {type: 'doc', id: 'cmd/oe/API', label: 'Orchestration Engine', key: 'cmd/oe/API'},
      {type: 'doc', id: 'cmd/pb/API', label: 'Portal Backend', key: 'cmd/pb/API'},
    ]);
  });

  it('has no APIs sidebar for an index that links no API page, and no Community sidebar for one with no Community section', () => {
    assert.deepEqual(Object.keys(buildSidebars(SECTIONS, urls)), ['docs']);
  });

  describe('with a Community section', () => {
    const community: IndexSection = {
      title: 'Community',
      intro: 'Everyone is welcome to contribute.',
      entries: [
        {kind: 'link', link: {label: 'GitHub Discussions', target: 'https://github.com/openndx/openndx/discussions', query: '', hash: '', external: true}, description: 'Ask questions'},
        {kind: 'link', link: {label: 'Architecture', target: 'docs/ARCHITECTURE.md', query: '', hash: ''}, description: 'Components and ports'},
        {kind: 'link', link: {label: 'How a query is answered', target: 'cmd/oe/README.md', query: '', hash: 'how-it-works'}},
      ],
    };
    const sidebars = buildSidebars([...SECTIONS, community], urls);

    it('gives it a sidebar of its own, which the docs sidebar leaves out', () => {
      assert.deepEqual(Object.keys(sidebars), ['docs', 'community']);
      assert.deepEqual(
        sidebars.docs.map((item) => item.label),
        ['Overview', 'Understand OpenNDX', 'Reference'],
      );
    });

    it('makes it one category whose landing page shows the lead paragraph and a card per entry, with its description', () => {
      assert.deepEqual(sidebars.community, [
        {
          type: 'category',
          label: 'Community',
          key: 'community',
          collapsed: false,
          link: {type: 'generated-index', slug: '/community', title: 'Community', description: 'Everyone is welcome to contribute.'},
          items: [
            {type: 'link', href: 'https://github.com/openndx/openndx/discussions', label: 'GitHub Discussions', key: 'community/github-discussions', customProps: {description: 'Ask questions'}},
            {type: 'doc', id: 'docs/ARCHITECTURE', label: 'Architecture', key: 'community/architecture', customProps: {description: 'Components and ports'}},
            {type: 'link', href: '/cmd/oe/#how-it-works', label: 'How a query is answered', key: 'community/how-a-query-is-answered'},
          ],
        },
      ]);
    });

    it('gives the landing page no description when the section has no lead paragraph', () => {
      const [category] = buildSidebars([{...community, intro: undefined}], urls).community;
      assert.deepEqual(category.type === 'category' && category.link, {type: 'generated-index', slug: '/community', title: 'Community'});
    });
  });
});

describe('docIdOf', () => {
  it('is the repository path without the extension', () => {
    assert.equal(docIdOf('cmd/ce/CONSENT_LIFECYCLE.md'), 'cmd/ce/CONSENT_LIFECYCLE');
    assert.equal(docIdOf('README.md'), 'README');
  });
});

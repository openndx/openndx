/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {apiPagesOf, communityPagesOf, linkTo, pagesOf, parseDocsIndex, urlOf} from './docsIndex.ts';
import type {IndexUrls} from './docsIndex.ts';

// An index in the shape of docs/README.md: a lead paragraph, then sections
// with lists and a table.
const INDEX = `# OpenNDX documentation

If you're new, start with the [walkthrough](../dev/WALKTHROUGH.md).

## Get started

- [Local end-to-end walkthrough](../dev/WALKTHROUGH.md): run the platform on one machine.
- [Manage members with the \`ondx\` CLI](../cmd/ondx/README.md)
- [How the Orchestration Engine answers a query](../cmd/oe/README.md#how-it-works)

## Reference

| Component            | Overview                      | Configuration                                      | HTTP API                               |
| -------------------- | ----------------------------- | -------------------------------------------------- | -------------------------------------- |
| Orchestration Engine | [README](../cmd/oe/README.md) | [CONFIGURATION.md](../cmd/oe/CONFIGURATION.md)     | [openapi.yaml](../cmd/oe/openapi.yaml) |
| \`ondx\` CLI         | [README](../cmd/ondx/README.md) | [Configuration](../cmd/ondx/README.md#configuration) | n/a                                  |

- [Architecture](ARCHITECTURE.md)
- [Discussions](https://github.com/openndx/openndx/discussions)
`;

describe('parseDocsIndex', () => {
  const {sections} = parseDocsIndex(INDEX);

  it('reads the ## sections in order, and skips what comes before the first', () => {
    assert.deepEqual(
      sections.map((section) => section.title),
      ['Get started', 'Reference'],
    );
  });

  it("resolves each link from docs/, and keeps its label as plain text and its fragment", () => {
    assert.deepEqual(sections[0].entries, [
      {kind: 'link', link: {label: 'Local end-to-end walkthrough', target: 'dev/WALKTHROUGH.md', query: '', hash: ''}, description: 'Run the platform on one machine.'},
      {kind: 'link', link: {label: 'Manage members with the ondx CLI', target: 'cmd/ondx/README.md', query: '', hash: ''}},
      {kind: 'link', link: {label: 'How the Orchestration Engine answers a query', target: 'cmd/oe/README.md', query: '', hash: 'how-it-works'}},
    ]);
  });

  it("reads a table row's first cell and a link from each other cell, labelled with its column", () => {
    const [engine, cli] = sections[1].entries;
    assert.deepEqual(engine, {
      kind: 'row',
      label: 'Orchestration Engine',
      cells: [
        {column: 'Overview', link: {label: 'README', target: 'cmd/oe/README.md', query: '', hash: ''}},
        {column: 'Configuration', link: {label: 'CONFIGURATION.md', target: 'cmd/oe/CONFIGURATION.md', query: '', hash: ''}},
        {column: 'HTTP API', link: {label: 'openapi.yaml', target: 'cmd/oe/openapi.yaml', query: '', hash: ''}},
      ],
    });
    assert.equal(cli.kind === 'row' && cli.label, 'ondx CLI');
    assert.equal(cli.kind === 'row' && cli.cells.length, 2, 'a cell without a link (n/a) is skipped');
  });

  it('resolves a reference-style link from its definition', () => {
    const [section] = parseDocsIndex(`## Get started

- [Walkthrough][walk]: run the platform on one machine.
- [Sample providers]
- [Nowhere][missing]

[walk]: ../dev/WALKTHROUGH.md
[sample providers]: ../dev/README.md#sample-people
`).sections;
    assert.deepEqual(section.entries, [
      {kind: 'link', link: {label: 'Walkthrough', target: 'dev/WALKTHROUGH.md', query: '', hash: ''}, description: 'Run the platform on one machine.'},
      {kind: 'link', link: {label: 'Sample providers', target: 'dev/README.md', query: '', hash: 'sample-people'}},
    ]);
  });

  it("keeps the text after an item's link and a colon as its description, with a capital letter unless it starts with code", () => {
    const [section] = parseDocsIndex(`## Community

- [Discussions](https://github.com/openndx/openndx/discussions): ask questions and discuss ideas
- [Contributing guide](../CONTRIBUTING.md): \`make\` targets, and the [CLA](../CLA.md) to sign
- [Make a release](RELEASE.md): open the release pull request,
  and merge it
- [Security policy](../SECURITY.md)
- [Token validation](../internal/authn/README.md), shared by the services
- See the [Code of Conduct](../CODE_OF_CONDUCT.md): how to behave
- [Empty](EMPTY.md):
`).sections;
    assert.deepEqual(
      section.entries.map((entry) => entry.kind === 'link' && entry.description),
      ['Ask questions and discuss ideas', 'make targets, and the CLA to sign', 'Open the release pull request, and merge it', undefined, undefined, undefined, undefined],
    );
  });

  it('keeps the paragraph right after a heading as its lead, and no paragraph that follows a list or a table', () => {
    const index = parseDocsIndex(`## Community

Everyone is welcome
to contribute.

- [Discussions](https://github.com/openndx/openndx/discussions)

## Reference

- [Architecture](ARCHITECTURE.md)

See also the [policy model](../cmd/pdp/POLICY_MODEL.md).
`);
    assert.deepEqual(
      index.sections.map((section) => section.intro),
      ['Everyone is welcome to contribute.', undefined],
    );
  });

  it("takes a reference-style link's URL from its identifier's first definition", () => {
    const [link] = parseDocsIndex('- [Walkthrough][walk]\n\n[walk]: ../dev/WALKTHROUGH.md\n[walk]: ../dev/README.md\n').links;
    assert.equal(link.target, 'dev/WALKTHROUGH.md');
  });

  it('keeps an absolute URL as it is', () => {
    const last = sections[1].entries.at(-1);
    assert.deepEqual(last, {kind: 'link', link: {label: 'Discussions', target: 'https://github.com/openndx/openndx/discussions', query: '', hash: '', external: true}});
  });

  it('keeps the query apart from the path, so the file still counts as a page', () => {
    const index = parseDocsIndex('## Guides\n\n- [Guide](GUIDE.md?source=index#setup)\n');
    assert.deepEqual(index.links, [{label: 'Guide', target: 'docs/GUIDE.md', query: '?source=index', hash: 'setup'}]);
    assert.ok(pagesOf(index).has('docs/GUIDE.md'));
  });

  it('decodes every escape in the path, # included', () => {
    const [link] = parseDocsIndex('- [Guide](../dev/guide%23one%20two.md)\n').links;
    assert.equal(link.target, 'dev/guide#one two.md');
  });

  it('keeps a decoded path that looks like a URL scheme a repository path', () => {
    const index = parseDocsIndex('- [Notes](../notes%3Av1.md)\n');
    assert.deepEqual(index.links, [{label: 'Notes', target: 'notes:v1.md', query: '', hash: ''}]);
    assert.ok(pagesOf(index).has('notes:v1.md'));
  });

  it('resolves a link to a fragment alone to the index itself', () => {
    const [link] = parseDocsIndex('- [Reference](#reference)\n').links;
    assert.deepEqual(link, {label: 'Reference', target: 'docs/README.md', query: '', hash: 'reference'});
  });

  it('rejects a link that starts at the repository root, leaves the repository or does not decode', () => {
    assert.throws(() => parseDocsIndex('- [OE](/cmd/oe/README.md)\n'), /docs\/README\.md: the link "\/cmd\/oe\/README\.md" starts at the repository root/);
    assert.throws(() => parseDocsIndex('- [Outside](../../outside.md)\n'), /the link "\.\.\/\.\.\/outside\.md" leaves the repository/);
    assert.throws(() => parseDocsIndex('- [Bad](bad%E0.md)\n'), /the link "bad%E0\.md" has a % escape that doesn't decode/);
  });
});

describe('apiPagesOf', () => {
  it("lists each table row's API page, labelled by its first cell, and skips a link to a file or to part of a page", () => {
    const index = parseDocsIndex(`## Reference

| Component             | HTTP API                                  |
| --------------------- | ----------------------------------------- |
| Orchestration Engine  | [API reference](../cmd/oe/API.md)         |
| Consent Engine        | [openapi.yaml](../cmd/ce/openapi.yaml)    |
| Portal Backend        | [API reference](../cmd/pb/API.md#members) |
| Policy Decision Point | [API reference](../cmd/pdp/API.md)        |

- [Consent Engine API](../cmd/ce/API.md)
`);
    assert.deepEqual(apiPagesOf(index.sections), [
      {label: 'Orchestration Engine', page: 'cmd/oe/API.md'},
      {label: 'Policy Decision Point', page: 'cmd/pdp/API.md'},
    ]);
  });
});

describe('communityPagesOf', () => {
  it("lists the pages the Community section links whole, and skips a link to part of a page, to another file or out of the site", () => {
    const index = parseDocsIndex(`## Run OpenNDX

- [Make a release](RELEASE.md)

## Community

- [Discussions](https://github.com/openndx/openndx/discussions): ask questions
- [Contributing guide](../CONTRIBUTING.md)
- [Viewing audit records](../CONTRIBUTING.md#viewing-audit-records)
- [License](../LICENSE)
- [Code of Conduct](../CODE_OF_CONDUCT.md)
`);
    assert.deepEqual(communityPagesOf(index.sections), ['CONTRIBUTING.md', 'CODE_OF_CONDUCT.md']);
  });

  it('is empty for an index with no Community section', () => {
    assert.deepEqual(communityPagesOf(parseDocsIndex(INDEX).sections), []);
  });
});

describe('pagesOf', () => {
  it('is the overview, the index and every Markdown file the index links', () => {
    assert.deepEqual([...pagesOf(parseDocsIndex(INDEX))].sort(), [
      'README.md',
      'cmd/oe/CONFIGURATION.md',
      'cmd/oe/README.md',
      'cmd/ondx/README.md',
      'dev/WALKTHROUGH.md',
      'docs/ARCHITECTURE.md',
      'docs/README.md',
    ]);
  });

  it('takes every link, not only the first of an item, a cell or a section', () => {
    const index = parseDocsIndex(`## Run OpenNDX

- [Deploy with Helm](../deploy/helm/openndx/README.md) and [the identity provider](../thunderid/README.md)
- Providers
  - [Add a data provider](../cmd/oe/PROVIDER_CONFIGURATION.md)
  - [Sample providers](../dev/README.md)

See also the [policy model](../cmd/pdp/POLICY_MODEL.md).

| Component | Overview |
| --- | --- |
| [Consent Engine](../cmd/ce/README.md) | [Lifecycle](../cmd/ce/CONSENT_LIFECYCLE.md) |
`);
    assert.deepEqual([...pagesOf(index)].sort(), [
      'README.md',
      'cmd/ce/CONSENT_LIFECYCLE.md',
      'cmd/ce/README.md',
      'cmd/oe/PROVIDER_CONFIGURATION.md',
      'cmd/pdp/POLICY_MODEL.md',
      'deploy/helm/openndx/README.md',
      'dev/README.md',
      'docs/README.md',
      'thunderid/README.md',
    ]);
    // The sidebar keeps one link per list item and per table cell.
    assert.deepEqual(
      index.sections[0].entries.map((entry) => (entry.kind === 'link' ? entry.link.target : entry.label)),
      ['deploy/helm/openndx/README.md', 'cmd/oe/PROVIDER_CONFIGURATION.md', 'Consent Engine'],
    );
  });
});

describe('linkTo', () => {
  it("finds the index's first link to a section, with its text", () => {
    const link = linkTo(parseDocsIndex(INDEX), {target: 'cmd/oe/README.md', hash: 'how-it-works'});
    assert.deepEqual(link, {label: 'How the Orchestration Engine answers a query', target: 'cmd/oe/README.md', query: '', hash: 'how-it-works'});
  });

  it('finds a link to a whole file only with no fragment, and nothing for a file the index does not link', () => {
    assert.equal(linkTo(parseDocsIndex(INDEX), {target: 'cmd/oe/README.md', hash: ''})?.label, 'README');
    assert.equal(linkTo(parseDocsIndex(INDEX), {target: 'cmd/pdp/README.md', hash: ''}), undefined);
  });
});

describe('urlOf', () => {
  const urls: IndexUrls = {
    pages: new Set(['cmd/oe/README.md', 'docs/README.md']),
    pagePath: (repoPath) => `/next/${repoPath.replace(/\/?README\.md$/, '')}/`,
    githubUrl: (repoPath) => `https://github.com/openndx/openndx/blob/main/${repoPath}`,
  };

  it('puts back the query and the fragment', () => {
    assert.equal(urlOf({label: 'OE', target: 'cmd/oe/README.md', query: '?source=index', hash: 'how-it-works'}, urls), '/next/cmd/oe/?source=index#how-it-works');
    assert.equal(urlOf({label: 'Spec', target: 'cmd/oe/openapi.yaml', query: '?plain=1', hash: ''}, urls), 'https://github.com/openndx/openndx/blob/main/cmd/oe/openapi.yaml?plain=1');
    assert.equal(urlOf({label: 'Reference', target: 'docs/README.md', query: '', hash: 'reference'}, urls), '/next/docs/#reference');
  });

  it('builds a URL for a repository path that looks like a URL scheme', () => {
    assert.equal(urlOf({label: 'Notes', target: 'notes:v1.md', query: '', hash: ''}, urls), 'https://github.com/openndx/openndx/blob/main/notes:v1.md');
  });

  it("gives a page its URL in the version, keeping the fragment", () => {
    assert.equal(urlOf({label: 'OE', target: 'cmd/oe/README.md', query: '', hash: 'how-it-works'}, urls), '/next/cmd/oe/#how-it-works');
  });

  it('sends a file that is not a page to GitHub, and keeps an absolute URL', () => {
    assert.equal(urlOf({label: 'Spec', target: 'cmd/oe/openapi.yaml', query: '', hash: ''}, urls), 'https://github.com/openndx/openndx/blob/main/cmd/oe/openapi.yaml');
    assert.equal(urlOf({label: 'Site', target: 'https://example.com/', query: '', hash: '', external: true}, urls), 'https://example.com/');
  });
});

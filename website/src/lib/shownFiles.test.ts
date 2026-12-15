/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {parseDocsIndex} from './docsIndex.ts';
import {shownFilesOf} from './shownFiles.ts';

const FILES: Record<string, string> = {
  'README.md': '# OpenNDX\n\n![Overview](docs/diagrams/overview.svg)\n',
  'docs/README.md': `# OpenNDX documentation

## Get started

- [Architecture](ARCHITECTURE.md)
- [How the Orchestration Engine answers a query](../cmd/oe/README.md#how-it-works)
- [Its API](../cmd/oe/openapi.yaml)
- [Policy model](../cmd/pdp/POLICY_MODEL.md)
- [Discussions](https://github.com/openndx/openndx/discussions)
`,
  'docs/ARCHITECTURE.md': '# Architecture\n\n![Components](diagrams/architecture.svg)\n\n![Badge](https://img.shields.io/badge/x-y-blue)\n',
  'cmd/oe/README.md': '# Orchestration Engine\n\n![Components](../../docs/diagrams/architecture.svg)\n\nSee [the schema](schema.graphql).\n',
  'cmd/pdp/POLICY_MODEL.md': '# Policy model\n\n<!-- docs-site: field-access-explorer ../../internal/pdp/decision/testdata/decide.golden.json -->\n',
};

describe('shownFilesOf', () => {
  it('lists the pages, the images they show from the repository and the files their markers name, once each, with why', () => {
    const index = parseDocsIndex(FILES['docs/README.md']);
    assert.deepEqual(shownFilesOf(index, (repoPath) => FILES[repoPath]), [
      {path: 'README.md', why: 'A page of the site'},
      {path: 'cmd/oe/README.md', why: 'A page of the site'},
      {path: 'cmd/pdp/POLICY_MODEL.md', why: 'A page of the site'},
      {path: 'docs/ARCHITECTURE.md', why: 'A page of the site'},
      {path: 'docs/README.md', why: 'A page of the site'},
      {path: 'docs/diagrams/architecture.svg', why: 'An image docs/ARCHITECTURE.md shows'},
      {path: 'docs/diagrams/overview.svg', why: 'An image README.md shows'},
      {path: 'internal/pdp/decision/testdata/decide.golden.json', why: 'A file a marker on cmd/pdp/POLICY_MODEL.md names'},
    ]);
  });
});

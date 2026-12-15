/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {markerFilesOf, markerOf} from './siteComponents.ts';

const PAGE = 'cmd/pdp/POLICY_MODEL.md';
const MARKER = '<!-- docs-site: field-access-explorer ../../internal/pdp/decision/testdata/decide.golden.json -->';

describe('markerOf', () => {
  it("reads a marker's component and the file it names, from the page's folder", () => {
    assert.deepEqual(markerOf(MARKER, PAGE), {component: 'FieldAccessExplorer', file: 'internal/pdp/decision/testdata/decide.golden.json'});
    assert.deepEqual(markerOf('<!--docs-site:field-access-explorer data.json-->\n', 'docs/README.md'), {component: 'FieldAccessExplorer', file: 'docs/data.json'});
    assert.deepEqual(markerOf('<!-- docs-site: api-reference openapi.yaml -->', 'cmd/pb/API.md'), {component: 'ApiReference', file: 'cmd/pb/openapi.yaml'});
  });

  it('leaves other comments alone', () => {
    assert.equal(markerOf('<!-- markdownlint-disable MD013 -->', PAGE), undefined);
    assert.equal(markerOf('<details><summary>More</summary>', PAGE), undefined);
  });

  it('rejects a marker in the wrong form, with an unknown name, or naming no file of the repository', () => {
    assert.throws(() => markerOf('<!-- docs-site: field-access-explorer -->', PAGE), /isn't in the form <!-- docs-site: <name> <file> -->/);
    assert.throws(() => markerOf('<!-- docs-site: policy-quiz quiz.json -->', PAGE), /names "policy-quiz", which isn't one of api-reference, field-access-explorer/);
    assert.throws(() => markerOf('<!-- docs-site: field-access-explorer https://example.com/d.json -->', PAGE), /isn't a file of the repository/);
    assert.throws(() => markerOf('<!-- docs-site: field-access-explorer ../../../d.json -->', PAGE), /leaves the repository/);
    assert.throws(() => markerOf('<!-- docs-site: field-access-explorer /d.json -->', PAGE), /starts at the repository root/);
  });

  it('rejects the names of properties that every object inherits', () => {
    for (const name of ['toString', 'constructor', '__proto__', 'hasOwnProperty']) {
      assert.throws(() => markerOf(`<!-- docs-site: ${name} data.json -->`, PAGE), new RegExp(`names "${name}", which isn't one of api-reference, field-access-explorer`));
    }
  });
});

describe('markerFilesOf', () => {
  it("lists the files a page's markers name, once each, and skips markers in code", () => {
    const markdown = `# Policy model

${MARKER}

Text.

${MARKER}

\`\`\`html
<!-- docs-site: field-access-explorer elsewhere.json -->
\`\`\`
`;
    assert.deepEqual(markerFilesOf(markdown, PAGE), ['internal/pdp/decision/testdata/decide.golden.json']);
  });
});

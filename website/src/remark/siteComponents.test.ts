/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {describe, it} from 'node:test';
import type {Root} from 'mdast';
import type {MdxJsxFlowElement} from 'mdast-util-mdx-jsx';
import remarkParse from 'remark-parse';
import {unified} from 'unified';
import {placeComponents} from './siteComponents.ts';

const PAGE = 'cmd/pdp/POLICY_MODEL.md';

/** A version's folder holding the given files. */
function versionDir(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-components-'));
  for (const [repoPath, contents] of Object.entries(files)) {
    fs.mkdirSync(path.join(dir, path.dirname(repoPath)), {recursive: true});
    fs.writeFileSync(path.join(dir, repoPath), contents);
  }
  return dir;
}

const parse = (markdown: string): Root => unified().use(remarkParse).parse(markdown) as Root;

describe('placeComponents', () => {
  it("replaces a marker with its component, given the named file from the page's version", () => {
    const dir = versionDir({'internal/pdp/decision/testdata/decide.golden.json': '[{"outcome": "allow"}]\n'});
    const tree = parse('## Decision rules\n\n<!-- docs-site: field-access-explorer ../../internal/pdp/decision/testdata/decide.golden.json -->\n\nText.\n');
    placeComponents(tree, PAGE, dir);
    const element = tree.children[1] as MdxJsxFlowElement;
    assert.equal(element.type, 'mdxJsxFlowElement');
    assert.equal(element.name, 'FieldAccessExplorer');
    assert.deepEqual(element.attributes, [{type: 'mdxJsxAttribute', name: 'data', value: '[{"outcome": "allow"}]\n'}]);
    assert.deepEqual(
      tree.children.map((node) => node.type),
      ['heading', 'mdxJsxFlowElement', 'paragraph'],
    );
  });

  it('leaves other comments in place', () => {
    const tree = parse('<!-- markdownlint-disable MD013 -->\n\nText.\n');
    placeComponents(tree, PAGE, versionDir({}));
    assert.equal(tree.children[0].type, 'html');
  });

  it('fails the build when the named file is missing from the version', () => {
    const tree = parse('<!-- docs-site: field-access-explorer missing.json -->\n');
    assert.throws(() => placeComponents(tree, PAGE, versionDir({})), /the marker names cmd\/pdp\/missing\.json, which doesn't exist/);
  });
});

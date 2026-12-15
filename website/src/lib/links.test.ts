/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import remarkParse from 'remark-parse';
import {unified} from 'unified';
import {definitionsOf, isExternal, resolveLink, suffixOf, unresolvedLink} from './links.ts';

describe('resolveLink', () => {
  it("resolves a path from the file's folder, keeping the query and the fragment apart", () => {
    assert.deepEqual(resolveLink('../cmd/oe/README.md', 'docs/README.md'), {kind: 'repo', path: 'cmd/oe/README.md', query: '', hash: ''});
    assert.deepEqual(resolveLink('config.example.yaml?plain=1#L5', 'cmd/oe/README.md'), {
      kind: 'repo',
      path: 'cmd/oe/config.example.yaml',
      query: '?plain=1',
      hash: 'L5',
    });
  });

  it('decodes every escape in the path, # and ? included', () => {
    assert.equal((resolveLink('guide%23one%3Ftwo%20three.md', 'dev/README.md') as {path: string}).path, 'dev/guide#one?two three.md');
  });

  it("gives a folder's path without its slash, and the repository root as ''", () => {
    assert.deepEqual(resolveLink('../../internal/oe/', 'cmd/oe/README.md'), {kind: 'repo', path: 'internal/oe', query: '', hash: ''});
    assert.deepEqual(resolveLink('./', 'README.md'), {kind: 'repo', path: '', query: '', hash: ''});
    assert.deepEqual(resolveLink('..', 'docs/README.md'), {kind: 'repo', path: '', query: '', hash: ''});
  });

  it('reads an empty path as the file itself', () => {
    assert.deepEqual(resolveLink('#reference', 'docs/README.md'), {kind: 'self', query: '', hash: 'reference'});
    assert.deepEqual(resolveLink('?plain=1', 'docs/README.md'), {kind: 'self', query: '?plain=1', hash: ''});
    assert.deepEqual(resolveLink('', 'docs/README.md'), {kind: 'self', query: '', hash: ''});
  });

  it('tells absolute URLs, paths from the root, paths out of the repository and bad escapes apart', () => {
    for (const url of ['https://example.com/a.md', 'mailto:security@opensource.lk', 'data:image/png;base64,AAAA', '//example.com/x']) {
      assert.deepEqual(resolveLink(url, 'docs/README.md'), {kind: 'external'}, url);
    }
    assert.deepEqual(resolveLink('/cmd/oe/README.md', 'docs/README.md'), {kind: 'rooted'});
    assert.deepEqual(resolveLink('../../outside.md', 'docs/README.md'), {kind: 'outside'});
    assert.deepEqual(resolveLink('../..', 'docs/README.md'), {kind: 'outside'});
    assert.deepEqual(resolveLink('bad%E0.md', 'docs/README.md'), {kind: 'malformed'});
  });

  it('keeps a file whose name only starts with two dots', () => {
    assert.deepEqual(resolveLink('..hidden.md', 'README.md'), {kind: 'repo', path: '..hidden.md', query: '', hash: ''});
  });
});

describe('suffixOf', () => {
  it('puts the query before the fragment, and leaves out what is empty', () => {
    assert.equal(suffixOf({query: '?plain=1', hash: 'L5'}), '?plain=1#L5');
    assert.equal(suffixOf({query: '', hash: 'usage'}), '#usage');
    assert.equal(suffixOf({query: '?plain=1', hash: ''}), '?plain=1');
    assert.equal(suffixOf({query: '', hash: ''}), '');
  });
});

describe('unresolvedLink', () => {
  it('names the file, the link and what is wrong with it', () => {
    assert.equal(unresolvedLink('docs/README.md', '../../x.md', 'outside').message, 'docs/README.md: the link "../../x.md" leaves the repository.');
  });
});

describe('isExternal', () => {
  it('tells absolute and protocol-relative URLs from repository paths', () => {
    assert.equal(isExternal('https://example.com/'), true);
    assert.equal(isExternal('mailto:security@opensource.lk'), true);
    assert.equal(isExternal('//example.com/x'), true);
    assert.equal(isExternal('../cmd/oe/README.md'), false);
    assert.equal(isExternal('cmd/oe/openapi.yaml'), false);
    assert.equal(isExternal('/cmd/oe/README.md'), false);
  });
});

describe('definitionsOf', () => {
  it("keeps an identifier's first definition, as CommonMark does", () => {
    const tree = unified().use(remarkParse).parse(`![x][diagram] [y][Spec]

[diagram]: images/first.svg
[diagram]: images/second.svg
[spec]: openapi.yaml
`);
    const definitions = definitionsOf(tree);
    assert.equal(definitions.get('diagram')?.url, 'images/first.svg');
    assert.equal(definitions.get('spec')?.url, 'openapi.yaml');
    assert.equal(definitions.size, 2);
  });
});

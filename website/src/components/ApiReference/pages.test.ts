/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {describe, it} from 'node:test';
import {apiPagesOf, parseDocsIndex} from '../../lib/docsIndex.ts';
import {INDEX_PATH, REPO_ROOT} from '../../lib/site.ts';
import {markerOf} from '../../lib/siteComponents.ts';

const read = (repoPath: string) => fs.readFileSync(path.join(REPO_ROOT, repoPath), 'utf8');

describe('the API pages', () => {
  it('cover every service with an openapi.yaml, and each shows its own service\'s spec', () => {
    const services = fs
      .readdirSync(path.join(REPO_ROOT, 'cmd'))
      .filter((name) => fs.existsSync(path.join(REPO_ROOT, 'cmd', name, 'openapi.yaml')))
      .sort();
    const pages = apiPagesOf(parseDocsIndex(read(INDEX_PATH)).sections).map(({page}) => page);
    assert.deepEqual([...pages].sort(), services.map((name) => `cmd/${name}/API.md`));
    for (const page of pages) {
      const markers = read(page)
        .split('\n')
        .map((line) => markerOf(line, page))
        .filter(Boolean);
      assert.deepEqual(markers, [{component: 'ApiReference', file: path.posix.join(path.posix.dirname(page), 'openapi.yaml')}], page);
    }
  });
});

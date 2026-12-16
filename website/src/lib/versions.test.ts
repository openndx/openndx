/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import path from 'node:path';
import {describe, it} from 'node:test';
import {basePathOf, pathWithin} from './versions.ts';

describe('basePathOf', () => {
  it('serves main at the root until a release has docs', () => {
    assert.equal(basePathOf('current', undefined), '');
  });

  it('serves the newest release at the root, main at /next and each other release under its name', () => {
    assert.equal(basePathOf('0.9', '0.9'), '');
    assert.equal(basePathOf('current', '0.9'), '/next');
    assert.equal(basePathOf('0.8', '0.9'), '/0.8');
  });
});

describe('pathWithin', () => {
  const version = path.join(path.sep, 'repo', 'website', 'versioned_docs', 'version-0.8');

  it("gives a file's path within the folder, with forward slashes", () => {
    assert.equal(pathWithin(version, path.join(version, 'cmd', 'oe', 'README.md')), 'cmd/oe/README.md');
  });

  it('keeps a file whose name starts with two dots inside the folder', () => {
    assert.equal(pathWithin(version, path.join(version, '..hidden.md')), '..hidden.md');
  });

  it('gives undefined for the folder above, or a file beside the folder', () => {
    assert.equal(pathWithin(version, path.dirname(version)), undefined);
    assert.equal(pathWithin(version, path.join(path.dirname(version), 'version-0.7', 'README.md')), undefined);
  });
});

/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {basePathOf} from './versions.ts';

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

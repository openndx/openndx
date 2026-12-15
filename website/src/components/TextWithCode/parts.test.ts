/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {codeIn, partsOf} from './parts.ts';

describe('partsOf', () => {
  it('splits a text into its plain and code parts', () => {
    assert.deepEqual(partsOf('It answers `CE_NOT_APPROVED` and the link.'), [
      {code: false, text: 'It answers '},
      {code: true, text: 'CE_NOT_APPROVED'},
      {code: false, text: ' and the link.'},
    ]);
  });

  it('keeps a text without backticks whole', () => {
    assert.deepEqual(partsOf('One query.'), [{code: false, text: 'One query.'}]);
  });

  it('leaves out empty parts, as at the start of a text that opens with code', () => {
    assert.deepEqual(partsOf('`expiredFields` lists them.'), [
      {code: true, text: 'expiredFields'},
      {code: false, text: ' lists them.'},
    ]);
  });

  it('throws on a backtick without its pair', () => {
    assert.throws(() => partsOf('It answers `CE_NOT_APPROVED and the link.'), /A backtick has no pair/);
  });
});

describe('codeIn', () => {
  it("lists a text's code parts in order", () => {
    assert.deepEqual(codeIn('`PDP_NOT_ALLOWED`, then `CE_NOT_APPROVED`.'), ['PDP_NOT_ALLOWED', 'CE_NOT_APPROVED']);
  });
});

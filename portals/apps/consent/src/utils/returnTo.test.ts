/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { returnToFrom } from './returnTo.ts';

test('returnToFrom returns to a path in the app, query string included', () => {
  for (const returnTo of ['/', '/?consentId=abc-123', '/consents', '/consents/abc-123', '/login?consentId=abc-123']) {
    assert.equal(returnToFrom({ returnTo }), returnTo);
  }
});

test('returnToFrom sends a path that leaves the app to "/"', () => {
  for (const returnTo of ['//other.example/consents', '/\\other.example/consents', 'https://other.example/', 'consents']) {
    assert.equal(returnToFrom({ returnTo }), '/', returnTo);
  }
});

test('returnToFrom sends a missing or malformed state to "/"', () => {
  for (const state of [undefined, null, {}, { returnTo: '' }, { returnTo: 42 }, 'returnTo']) {
    assert.equal(returnToFrom(state), '/', JSON.stringify(state));
  }
});

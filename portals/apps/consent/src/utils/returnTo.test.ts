/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { returnToFrom, returnToFromSignInError } from './returnTo.ts';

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

// The shape react-oidc-context gives a failed sign-in callback: its innerError is oidc-client-ts's
// ErrorResponse, whose state is the data the sign-in request carried
const signInError = (innerError: unknown) => ({
  name: 'ErrorResponse',
  message: 'access_denied',
  innerError,
  source: 'signinCallback',
});

test('returnToFromSignInError returns to the page a refused sign-in started from', () => {
  for (const returnTo of ['/?consentId=abc-123', '/consents/abc-123', '/consents']) {
    assert.equal(returnToFromSignInError(signInError({ error: 'access_denied', state: { returnTo } })), returnTo);
  }
});

test('returnToFromSignInError sends an error without a usable state to "/"', () => {
  const errors = [
    undefined,
    null,
    signInError(new Error('No matching state found in storage')),
    signInError({ error: 'access_denied', state: { returnTo: '//other.example/consents' } }),
  ];
  for (const error of errors) {
    assert.equal(returnToFromSignInError(error), '/');
  }
});

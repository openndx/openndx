/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatAppName } from './format.ts';

test('formatAppName names the application by the name it is registered under', () => {
  assert.equal(formatAppName({ appId: 'client-123', appName: 'Passport Application' }), 'Passport Application');
});

test('formatAppName names an application without a name by its client ID', () => {
  // The Consent Engine sends null for a consent without a name
  for (const appName of [null, undefined, '']) {
    assert.equal(formatAppName({ appId: 'client-123', appName }), 'client-123', String(appName));
  }
});

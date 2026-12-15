/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {describe, it} from 'node:test';
import {REPO_ROOT} from '../../lib/site.ts';
import {decisionFor, GRANT_CHOICES, outcomesOf, parseDecisions, POLICIES, resultOf, TONE_OF, TONES} from './decisions.ts';

const rows = parseDecisions(fs.readFileSync(path.join(REPO_ROOT, 'internal/pdp/decision/testdata/decide.golden.json'), 'utf8'));

describe('the field access explorer', () => {
  it("covers every policy and grant TestDecide checks, and nothing else", () => {
    const grants = ['none', 'plain', 'plain_expired', 'plain_at_expiry', 'bypass', 'bypass_expired'];
    for (const policy of POLICIES) {
      for (const grant of grants) {
        const matches = rows.filter(
          (row) => row.application && row.requiresAllowlist === policy.requiresAllowlist && row.requiresConsent === policy.requiresConsent && row.grant === grant,
        );
        assert.equal(matches.length, 1, `${policy.label}, ${grant}`);
      }
    }
    assert.equal(rows.filter((row) => row.application).length, POLICIES.length * grants.length);
  });

  it('finds one decision for every choice a reader can make', () => {
    for (const policy of POLICIES) {
      for (const {grant} of GRANT_CHOICES) {
        assert.ok(decisionFor(rows, policy.requiresAllowlist, policy.requiresConsent, grant), `${policy.label}, ${grant}`);
      }
    }
  });

  it("shows the PDP's own decisions", () => {
    const of = (requiresAllowlist: boolean, requiresConsent: boolean, grant: Parameters<typeof decisionFor>[3]) => {
      const row = decisionFor(rows, requiresAllowlist, requiresConsent, grant)!;
      return [row.outcome, row.reason, ...row.obligations].filter(Boolean).join(' ');
    };
    assert.equal(of(true, false, 'none'), 'deny not_allowlisted');
    assert.equal(of(true, false, 'plain_expired'), 'expired grant_expired');
    assert.equal(of(true, true, 'plain'), 'consent_required');
    assert.equal(of(false, true, 'bypass'), 'allow consent_bypassed audit.consent_bypassed');
    assert.equal(of(false, false, 'plain_expired'), 'allow');
  });

  it("names only the Orchestration Engine's error codes and response fields", () => {
    const configuration = fs.readFileSync(path.join(REPO_ROOT, 'cmd/oe/CONFIGURATION.md'), 'utf8');
    const named = new Set(rows.flatMap((row) => [...resultOf(row).matchAll(/`([^`]+)`/g)].map((match) => match[1])));
    assert.deepEqual([...named].sort(), ['CE_NOT_APPROVED', 'PDP_NOT_ALLOWED', 'expiredFields', 'unauthorizedFields']);
    for (const name of named) {
      assert.ok(configuration.includes(`\`${name}\``), `${name} is in cmd/oe/CONFIGURATION.md`);
    }
  });

  it("rejects a decision whose outcome it doesn't describe", () => {
    assert.throws(() => parseDecisions('[{"case": "new", "outcome": "inactive"}]'), /the outcome "inactive", which the field access explorer doesn't describe/);
  });

  it('gives every outcome a badge colour, and its key explains each colour once', () => {
    for (const row of rows) {
      assert.ok(TONE_OF[row.outcome], `${row.outcome} has a badge colour`);
    }
    const listed = TONES.map(({tone}) => tone);
    assert.equal(new Set(listed).size, listed.length, 'the key lists each colour once');
    assert.deepEqual([...new Set(Object.values(TONE_OF))].sort(), [...listed].sort(), 'the key lists exactly the colours the badges use');
    assert.deepEqual(outcomesOf('refused'), ['deny', 'expired']);
  });
});

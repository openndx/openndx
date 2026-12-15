/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {describe, it} from 'node:test';
import {REPO_ROOT} from '../../lib/site.ts';
import {codeIn} from '../TextWithCode/parts.ts';
import {decisionFor, GRANT_CHOICES, outcomesOf, parseDecisions, POLICIES, resultOf, TONE_OF, TONES} from './decisions.ts';
import type {DecisionRow} from './decisions.ts';

const rows = parseDecisions(fs.readFileSync(path.join(REPO_ROOT, 'internal/pdp/decision/testdata/decide.golden.json'), 'utf8'));

/** A decisions file with one row for each policy and grant a reader can pick, named after them. */
function fixture(): DecisionRow[] {
  return POLICIES.flatMap((policy) =>
    GRANT_CHOICES.map(({grant}) => ({
      case: `${policy.label}, ${grant}`,
      requiresAllowlist: policy.requiresAllowlist,
      requiresConsent: policy.requiresConsent,
      grant,
      application: true,
      outcome: 'allow' as const,
      reason: '',
      obligations: [],
    })),
  );
}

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

  it('looks up the decision for a policy and a grant', () => {
    const table = fixture();
    assert.equal(decisionFor(table, true, false, 'plain_expired').case, 'Allow-list only, plain_expired');
    assert.equal(decisionFor(table, false, true, 'bypass').case, 'Consent only, bypass');
    assert.throws(() => decisionFor(table, true, true, 'plain_at_expiry'), /No decision for requiresAllowlist true, requiresConsent true and the grant plain_at_expiry/);
  });

  it('fails the build when a policy and grant a reader can pick has no decision, or more than one', () => {
    const missing = fixture().filter((row) => row.case !== 'Allow-list only, bypass');
    assert.throws(() => parseDecisions(JSON.stringify(missing)), /no decisions for Allow-list only with a consent bypass grant; the field access explorer needs exactly one/);
    const doubled = [...fixture(), fixture()[0]];
    assert.throws(() => parseDecisions(JSON.stringify(doubled)), /2 decisions for Allow-list and consent with no grant/);
    assert.equal(parseDecisions(JSON.stringify(fixture())).length, POLICIES.length * GRANT_CHOICES.length);
  });

  it("names only the Orchestration Engine's error codes and response fields", () => {
    const configuration = fs.readFileSync(path.join(REPO_ROOT, 'cmd/oe/CONFIGURATION.md'), 'utf8');
    const named = new Set(rows.flatMap((row) => codeIn(resultOf(row))));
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

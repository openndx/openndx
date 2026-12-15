/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The field access explorer's data: the decisions the Policy Decision Point's
// TestDecide writes to internal/pdp/decision/testdata/decide.golden.json, and
// what the Orchestration Engine does with each outcome. The decisions are the
// PDP's own, so they can't drift from its rules. What the Orchestration Engine
// does is written here, in resultOf, and the tests check the codes and fields
// it names against the Orchestration Engine's CONFIGURATION.md.

export type GrantState = 'none' | 'plain' | 'plain_expired' | 'plain_at_expiry' | 'bypass' | 'bypass_expired';
export type Outcome = 'allow' | 'deny' | 'expired' | 'consent_required';

/** One row of the golden file: a case of TestDecide and the PDP's decision. */
export interface DecisionRow {
  case: string;
  requiresAllowlist: boolean;
  requiresConsent: boolean;
  grant: GrantState;
  /** Whether the request had an application ID. */
  application: boolean;
  outcome: Outcome;
  reason: string;
  obligations: string[];
}

/**
 * The grants a reader can choose. The explorer leaves out a grant at the very
 * moment it expires, and requests without an application ID, which the
 * endpoint rejects before any rule runs.
 */
export const GRANT_CHOICES: ReadonlyArray<{grant: GrantState; label: string}> = [
  {grant: 'none', label: 'No grant'},
  {grant: 'plain', label: 'A grant'},
  {grant: 'plain_expired', label: 'An expired grant'},
  {grant: 'bypass', label: 'A consent bypass grant'},
  {grant: 'bypass_expired', label: 'An expired consent bypass grant'},
];

/** The field policies, as the policy model's table lays them out. */
export const POLICIES: ReadonlyArray<{requiresAllowlist: boolean; requiresConsent: boolean; label: string}> = [
  {requiresAllowlist: true, requiresConsent: true, label: 'Allow-list and consent'},
  {requiresAllowlist: true, requiresConsent: false, label: 'Allow-list only'},
  {requiresAllowlist: false, requiresConsent: true, label: 'Consent only'},
  {requiresAllowlist: false, requiresConsent: false, label: 'Neither (public)'},
];

const OUTCOMES: ReadonlySet<string> = new Set<Outcome>(['allow', 'deny', 'expired', 'consent_required']);

/** A badge colour: what the application gets for a field. */
export type Tone = 'data' | 'consent' | 'refused';

/** Each outcome's badge colour. `deny` and `expired` share one: both refuse the whole query. */
export const TONE_OF: Readonly<Record<Outcome, Tone>> = {
  allow: 'data',
  consent_required: 'consent',
  deny: 'refused',
  expired: 'refused',
};

/** What each badge colour means, as the key under the grid lists them. */
export const TONES: ReadonlyArray<{tone: Tone; meaning: string}> = [
  {tone: 'data', meaning: "the field's data"},
  {tone: 'consent', meaning: 'the data once the owner approves'},
  {tone: 'refused', meaning: 'nothing: the whole query is refused'},
];

/** The outcomes whose badges have this colour. */
export function outcomesOf(tone: Tone): Outcome[] {
  return (Object.keys(TONE_OF) as Outcome[]).filter((outcome) => TONE_OF[outcome] === tone);
}

/** The decisions for a field with this policy, requested by an application with this grant. */
function decisionsFor(rows: DecisionRow[], requiresAllowlist: boolean, requiresConsent: boolean, grant: GrantState): DecisionRow[] {
  return rows.filter(
    (row) => row.application && row.requiresAllowlist === requiresAllowlist && row.requiresConsent === requiresConsent && row.grant === grant,
  );
}

/**
 * The rows of a golden file. Each release's page reads its own release's file,
 * so a file that the explorer can't show in full fails the build: a row with
 * an outcome it doesn't know, or a policy and grant a reader can pick with no
 * decision, or more than one.
 */
export function parseDecisions(json: string): DecisionRow[] {
  const rows = JSON.parse(json) as DecisionRow[];
  if (!Array.isArray(rows)) {
    throw new Error('The decisions file holds no list of decisions.');
  }
  for (const row of rows) {
    if (!OUTCOMES.has(row.outcome)) {
      throw new Error(`The decision "${row.case}" has the outcome "${row.outcome}", which the field access explorer doesn't describe.`);
    }
  }
  for (const policy of POLICIES) {
    for (const {grant, label} of GRANT_CHOICES) {
      const found = decisionsFor(rows, policy.requiresAllowlist, policy.requiresConsent, grant).length;
      if (found !== 1) {
        throw new Error(`The decisions file has ${found || 'no'} decision${found === 1 ? '' : 's'} for ${policy.label} with ${label.toLowerCase()}; the field access explorer needs exactly one.`);
      }
    }
  }
  return rows;
}

/** The PDP's decision for a field with this policy, requested by an application with this grant. */
export function decisionFor(rows: DecisionRow[], requiresAllowlist: boolean, requiresConsent: boolean, grant: GrantState): DecisionRow {
  const [row] = decisionsFor(rows, requiresAllowlist, requiresConsent, grant);
  if (!row) {
    throw new Error(`No decision for requiresAllowlist ${requiresAllowlist}, requiresConsent ${requiresConsent} and the grant ${grant}.`);
  }
  return row;
}

/** What the application gets for the field, given the PDP's decision. Codes are in backticks. */
export function resultOf(row: DecisionRow): string {
  switch (row.outcome) {
    case 'allow':
      return row.obligations.includes('audit.consent_bypassed')
        ? "The field's data, without asking the owner. The Orchestration Engine flags the read in its audit records."
        : "The field's data.";
    case 'deny':
      return 'Nothing. The Orchestration Engine refuses the whole query with `PDP_NOT_ALLOWED` and lists the field in `unauthorizedFields`.';
    case 'expired':
      return 'Nothing. The Orchestration Engine refuses the whole query with `PDP_NOT_ALLOWED` and lists the field in `expiredFields`, so the application knows to renew its access.';
    case 'consent_required':
      return "The field's data once the owner approves. Until then, the Orchestration Engine answers `CE_NOT_APPROVED`, with the Consent Portal's link.";
  }
}

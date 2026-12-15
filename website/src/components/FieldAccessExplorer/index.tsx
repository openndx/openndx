/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The field access explorer, on the policy model's page: pick the
// application's grant for a field, and see the PDP's decision for each field
// policy, then what the application gets for the one picked. `data` is the
// golden file of the PDP's decision test, which the page's marker names.

import {useId, useMemo, useState} from 'react';
import type {ReactNode} from 'react';
import {decisionFor, GRANT_CHOICES, outcomesOf, parseDecisions, POLICIES, resultOf, TONE_OF, TONES} from './decisions.ts';
import type {DecisionRow, GrantState} from './decisions.ts';
import styles from './styles.module.css';

export default function FieldAccessExplorer({data}: {data: string}): ReactNode {
  const rows = useMemo(() => parseDecisions(data), [data]);
  const [grant, setGrant] = useState<GrantState>('plain');
  const [picked, setPicked] = useState(0);
  const policy = POLICIES[picked];
  const decision = decisionFor(rows, policy.requiresAllowlist, policy.requiresConsent, grant);
  const grantLabel = GRANT_CHOICES.find((choice) => choice.grant === grant)?.label ?? grant;
  const keyLabel = useId();

  return (
    <div className={styles.explorer}>
      <h3 className={styles.heading}>Try the rules</h3>
      <p className={styles.lead}>Pick the application's grant for a field, then a field policy.</p>
      <div className={styles.grants} role="group" aria-label="The application's grant for the field">
        {GRANT_CHOICES.map((choice) => (
          <button key={choice.grant} type="button" aria-pressed={choice.grant === grant} onClick={() => setGrant(choice.grant)}>
            {choice.label}
          </button>
        ))}
      </div>
      <table className={styles.matrix}>
        <caption className={styles.hidden}>The PDP's decision for each field policy, with {grantLabel.toLowerCase()}</caption>
        <thead>
          <tr>
            <td />
            <th scope="col">
              <code>requiresConsent: true</code>
            </th>
            <th scope="col">
              <code>requiresConsent: false</code>
            </th>
          </tr>
        </thead>
        <tbody>
          {[true, false].map((requiresAllowlist) => (
            <tr key={String(requiresAllowlist)}>
              <th scope="row">
                <code>requiresAllowlist: {String(requiresAllowlist)}</code>
              </th>
              {[true, false].map((requiresConsent) => {
                const index = POLICIES.findIndex((item) => item.requiresAllowlist === requiresAllowlist && item.requiresConsent === requiresConsent);
                const cell = decisionFor(rows, requiresAllowlist, requiresConsent, grant);
                return (
                  <td key={String(requiresConsent)}>
                    <button
                      type="button"
                      className={styles[TONE_OF[cell?.outcome ?? 'deny']]}
                      aria-pressed={index === picked}
                      aria-label={`${POLICIES[index].label}: ${cell?.outcome ?? 'no decision'}`}
                      onClick={() => setPicked(index)}>
                      <span className={styles.policy}>{POLICIES[index].label}</span>
                      <code>{cell?.outcome}</code>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className={styles.key}>
        <span id={keyLabel}>The application gets:</span>
        <ul aria-labelledby={keyLabel}>
          {TONES.map(({tone, meaning}) => (
            <li key={tone} className={styles[tone]}>
              {outcomesOf(tone).map((outcome) => (
                <code key={outcome}>{outcome}</code>
              ))}
              <span>{meaning}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.result} aria-live="polite">
        {decision && <Result row={decision} policy={policy.label} grant={grantLabel} />}
      </div>
    </div>
  );
}

function Result({row, policy, grant}: {row: DecisionRow; policy: string; grant: string}): ReactNode {
  return (
    <>
      <p>
        <b>
          {policy}, with {grant.toLowerCase()}.
        </b>{' '}
        The PDP decides <code>{row.outcome}</code>
        {row.reason && (
          <>
            {' '}
            for the reason <code>{row.reason}</code>
          </>
        )}
        {row.obligations.length > 0 && (
          <>
            , with the obligation <code>{row.obligations.join(', ')}</code>
          </>
        )}
        .
      </p>
      <p>
        <b>The application gets:</b> {withCode(resultOf(row))}
      </p>
    </>
  );
}

/** Text with each part in backticks shown as code. */
function withCode(text: string): ReactNode[] {
  return text.split('`').map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part));
}

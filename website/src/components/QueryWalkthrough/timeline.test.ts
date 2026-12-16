/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {STEPS} from './steps.ts';
import type {Step} from './steps.ts';
import {timeline} from './timeline.ts';

function step(title: string): Step {
  const found = STEPS.find((item) => item.title === title);
  assert.ok(found, `a step is called "${title}"`);
  return found;
}

describe('the walkthrough timeline', () => {
  it('starts each beat when the one before it ends: 700 ms a trip, 900 ms of work', () => {
    assert.deepEqual(
      timeline(step('Consent')).beats.map(({at}) => at),
      [0, 700, 1600, 2500, 3200],
    );
  });

  it('gives tokens that travel at once one trip, and nodes that work at once one turn', () => {
    const {beats, ms} = timeline(step('Parallel fetch'));
    assert.deepEqual(
      beats.map(({at}) => at),
      [0, 700, 1600],
    );
    assert.equal(ms, 2600);
  });

  it('shows each step for its beats, then a 300 ms pause', () => {
    assert.deepEqual(
      STEPS.map((item) => timeline(item).ms),
      [1000, 1200, 2600, 4200, 2600, 1900],
    );
  });
});

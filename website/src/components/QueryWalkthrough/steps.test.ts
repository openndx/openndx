/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {describe, it} from 'node:test';
import {REPO_ROOT} from '../../lib/site.ts';
import {LAYOUTS, STEPS} from './steps.ts';

/** The codes in the Orchestration Engine's error-code table, cmd/oe/CONFIGURATION.md#error-codes. */
function errorCodes(): Set<string> {
  const markdown = fs.readFileSync(path.join(REPO_ROOT, 'cmd/oe/CONFIGURATION.md'), 'utf8');
  const section = markdown.split(/^## /m).find((part) => part.startsWith('Error codes'));
  assert.ok(section, 'cmd/oe/CONFIGURATION.md has an "Error codes" section');
  return new Set([...section.matchAll(/^\| `([A-Z_]+)`/gm)].map((match) => match[1]));
}

describe('the query walkthrough', () => {
  it("names only the Orchestration Engine's error codes", () => {
    const codes = errorCodes();
    const named = STEPS.flatMap((step) => [...step.text.matchAll(/`([^`]+)`/g)].map((match) => match[1]));
    assert.deepEqual(named, ['PDP_NOT_ALLOWED', 'CE_NOT_APPROVED', 'PROVIDER_ERROR']);
    for (const code of named) {
      assert.ok(codes.has(code), `${code} is in cmd/oe/CONFIGURATION.md's error codes`);
    }
  });

  it('draws, in both layouts, every node and path a step lights up', () => {
    for (const [name, layout] of Object.entries(LAYOUTS)) {
      for (const step of STEPS) {
        for (const node of step.nodes) {
          assert.ok(layout.nodes[node], `the ${name} drawing has ${node}`);
        }
        for (const route of step.paths) {
          assert.ok(layout.paths[route], `the ${name} drawing has ${route}`);
        }
      }
    }
  });

  it('keeps every box inside its drawing', () => {
    for (const [name, layout] of Object.entries(LAYOUTS)) {
      for (const [id, {box}] of Object.entries(layout.nodes)) {
        assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.w <= layout.width && box.y + box.h <= layout.height, `${id} fits the ${name} drawing`);
      }
    }
  });
});

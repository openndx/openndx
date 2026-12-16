/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {describe, it} from 'node:test';
import {linkTo} from '../../lib/docsIndex.ts';
import {REPO_ROOT} from '../../lib/site.ts';
import {readCurrentIndex} from '../../lib/versions.ts';
import {codeIn} from '../TextWithCode/parts.ts';
import {LAYOUTS, SOURCE, STEPS} from './steps.ts';
import type {Box, NodeId, PathId} from './steps.ts';

/**
 * The boxes each path joins, in the direction it's drawn. Its arrowhead goes
 * at the second, or at the first in a step that goes back.
 */
const PATH_ENDS: Record<PathId, [NodeId, NodeId]> = {
  query: ['app', 'oe'],
  pdp: ['oe', 'pdp'],
  ce: ['oe', 'ce'],
  owner: ['ce', 'owner'],
  identity: ['oe', 'identity'],
  civil: ['oe', 'civil'],
};

/** The first and last points of a path drawn with M, H, V and C commands, which are all the drawings use. */
function endsOf(d: string): {start: [number, number]; end: [number, number]} {
  const arity: Record<string, number> = {M: 2, H: 1, V: 1, C: 6};
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+/g) ?? [];
  let [x, y] = [0, 0];
  let start: [number, number] | undefined;
  for (let i = 0; i < tokens.length; ) {
    const command = tokens[i++];
    assert.ok(command in arity, `"${d}" uses only M, H, V and C, each written out`);
    const args = tokens.slice(i, i + arity[command]).map(Number);
    i += arity[command];
    if (command === 'H') {
      x = args[0];
    } else if (command === 'V') {
      y = args[0];
    } else {
      [x, y] = args.slice(-2);
    }
    start ??= [x, y];
  }
  assert.ok(start, `"${d}" has a point`);
  return {start, end: [x, y]};
}

/** Whether a point lies on a box's edge. */
function onEdge(box: Box, [x, y]: [number, number]): boolean {
  const inX = x >= box.x && x <= box.x + box.w;
  const inY = y >= box.y && y <= box.y + box.h;
  return ((x === box.x || x === box.x + box.w) && inY) || ((y === box.y || y === box.y + box.h) && inX);
}

/** The codes in the Orchestration Engine's error-code table, cmd/oe/CONFIGURATION.md#error-codes. */
function errorCodes(): Set<string> {
  const markdown = fs.readFileSync(path.join(REPO_ROOT, 'cmd/oe/CONFIGURATION.md'), 'utf8');
  const section = markdown.split(/^## /m).find((part) => part.startsWith('Error codes'));
  assert.ok(section, 'cmd/oe/CONFIGURATION.md has an "Error codes" section');
  return new Set([...section.matchAll(/^\| `([A-Z_]+)`/gm)].map((match) => match[1]));
}

describe('the query walkthrough', () => {
  it("links the section it restates, which main's documentation index links", () => {
    assert.ok(linkTo(readCurrentIndex(), SOURCE), `docs/README.md links ${SOURCE.target}#${SOURCE.hash}`);
  });

  it("names only the Orchestration Engine's error codes", () => {
    const codes = errorCodes();
    const named = STEPS.flatMap((step) => codeIn(step.text));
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

  it('draws every path from the box it starts at to the box its arrowhead points to', () => {
    for (const [name, layout] of Object.entries(LAYOUTS)) {
      for (const [route, [from, to]] of Object.entries(PATH_ENDS) as [PathId, [NodeId, NodeId]][]) {
        const {start, end} = endsOf(layout.paths[route]);
        assert.ok(onEdge(layout.nodes[from].box, start), `the ${name} drawing's ${route} path starts on ${from}'s edge`);
        assert.ok(onEdge(layout.nodes[to].box, end), `the ${name} drawing's ${route} path ends on ${to}'s edge`);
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

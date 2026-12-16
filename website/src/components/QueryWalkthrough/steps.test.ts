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
import type {Beat, Box, NodeId, PathId, Step} from './steps.ts';

/**
 * The boxes each path joins, in the direction it's drawn. A token travels from
 * the first to the second, or back the other way, and an arrowhead points at
 * each box a token travels to.
 */
const PATH_ENDS: Record<PathId, [NodeId, NodeId]> = {
  query: ['app', 'oe'],
  pdp: ['oe', 'pdp'],
  ce: ['oe', 'ce'],
  owner: ['ce', 'owner'],
  identity: ['oe', 'identity'],
  civil: ['oe', 'civil'],
};

/** The paths a step's tokens travel. */
function travelled(step: Step): PathId[] {
  return step.beats.flatMap((beat) => ('travel' in beat ? beat.travel : []));
}

/** The boxes a beat starts from and ends at: its trips' ends, the way they go, or the nodes that work. */
function beatEnds(beat: Beat): {from: NodeId[]; to: NodeId[]} {
  if ('work' in beat) {
    return {from: beat.work, to: beat.work};
  }
  const trips = beat.travel.map((path) => (beat.back ? [...PATH_ENDS[path]].reverse() : PATH_ENDS[path]));
  return {from: trips.map(([from]) => from), to: trips.map(([, to]) => to)};
}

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
        for (const path of travelled(step)) {
          assert.ok(layout.paths[path], `the ${name} drawing has ${path}`);
        }
      }
    }
  });

  // The Orchestration Engine is lit in every step, so a step with no beat
  // would look like the step before it.
  it('moves a token or rings a node in every step', () => {
    for (const step of STEPS) {
      assert.ok(step.beats.length > 0, `"${step.title}" has a beat`);
    }
  });

  it('lights up both ends of every trip, and every node that works', () => {
    for (const step of STEPS) {
      for (const beat of step.beats) {
        const {from, to} = beatEnds(beat);
        for (const node of [...from, ...to]) {
          assert.ok(step.nodes.includes(node), `"${step.title}" lights up ${node}`);
        }
      }
    }
  });

  it('starts every trip where the beat before it ended, round the whole cycle', () => {
    const beats = STEPS.flatMap((step) => step.beats.map((beat) => ({title: step.title, beat})));
    beats.forEach(({title, beat}, index) => {
      if (!('travel' in beat)) {
        return;
      }
      const reached = beatEnds(beats[(index + beats.length - 1) % beats.length].beat).to;
      for (const node of beatEnds(beat).from) {
        assert.ok(reached.includes(node), `"${title}" sends a token from ${node}, where the beat before it ended`);
      }
    });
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

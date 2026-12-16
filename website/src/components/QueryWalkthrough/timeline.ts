/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// When the walkthrough's beats run while it plays, and how long each step
// shows. Tokens that travel at once share one trip's time.

import type {Beat, Step} from './steps.ts';

/** How long a token takes along a path, and a node works on the query. */
export const TRAVEL_MS = 700;
export const WORK_MS = 900;
/** The pause after a step's last beat, before the next step shows. */
export const PAUSE_MS = 300;

/** When each of a step's beats starts, in ms from the step's start, and how long the step shows. */
export function timeline(step: Step): {beats: {beat: Beat; at: number}[]; ms: number} {
  let at = 0;
  const beats = step.beats.map((beat) => {
    const start = at;
    at += 'travel' in beat ? TRAVEL_MS : WORK_MS;
    return {beat, at: start};
  });
  return {beats, ms: at + PAUSE_MS};
}

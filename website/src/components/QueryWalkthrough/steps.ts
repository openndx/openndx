/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The steps of the home page's query walkthrough, and the drawing they light
// up. The steps restate SOURCE, "How it works" in cmd/oe/README.md, so change
// them together. A step marks an error code with backticks, and steps.test.ts
// checks that each is one of the Orchestration Engine's.

/** The section the steps restate. The walkthrough links it, with the documentation index's text. */
export const SOURCE = {target: 'cmd/oe/README.md', hash: 'how-it-works'};

export type NodeId = 'app' | 'owner' | 'oe' | 'pdp' | 'ce' | 'identity' | 'civil';
export type PathId = 'query' | 'pdp' | 'ce' | 'owner' | 'identity' | 'civil';

/** OpenNDX's own components. The other nodes are the parties it serves. */
export const OPENNDX_NODES: ReadonlySet<NodeId> = new Set(['oe', 'pdp', 'ce']);

/**
 * One beat of a step: tokens travel paths at once, the way each is drawn or,
 * with `back`, the other way; or nodes work on the query, each with a ring.
 */
export type Beat = {travel: PathId[]; back?: boolean} | {work: NodeId[]};

export interface Step {
  title: string;
  /** Plain text, with each error code in backticks. */
  text: string;
  /** The nodes the step lights up. */
  nodes: NodeId[];
  /** What happens, one beat after another. The step lights up every path a token travels. */
  beats: Beat[];
}

export const STEPS: Step[] = [
  {
    title: 'One query',
    text: 'The consumer app sends one GraphQL query to the Orchestration Engine, with its access token.',
    nodes: ['app', 'oe'],
    beats: [{travel: ['query']}],
  },
  {
    title: 'Plan',
    text: 'The Orchestration Engine checks the token and the query, and plans one sub-query per provider from the consumer schema.',
    nodes: ['oe'],
    beats: [{work: ['oe']}],
  },
  {
    title: 'Policy check',
    text: "The Policy Decision Point decides each field from its policy and the app's grants. If any field is refused, or needs the allow-list and its grant has expired, the Orchestration Engine refuses the whole query with `PDP_NOT_ALLOWED`.",
    nodes: ['oe', 'pdp'],
    beats: [{travel: ['pdp']}, {work: ['pdp']}, {travel: ['pdp'], back: true}],
  },
  {
    // The owner approves out of band: the app repeats the query after it, as the text says.
    title: 'Consent',
    text: "For fields that need the data owner's consent, the Orchestration Engine asks the Consent Engine. Until the owner approves in the Consent Portal, the app gets `CE_NOT_APPROVED` and the portal's link, and then sends the query again.",
    nodes: ['oe', 'ce', 'owner'],
    beats: [{travel: ['ce']}, {work: ['ce']}, {work: ['owner']}, {travel: ['owner'], back: true}, {travel: ['ce'], back: true}],
  },
  {
    title: 'Parallel fetch',
    text: 'The Orchestration Engine sends each provider only its own fields, all at once.',
    nodes: ['oe', 'identity', 'civil'],
    beats: [{travel: ['identity', 'civil']}, {work: ['identity', 'civil']}, {travel: ['identity', 'civil'], back: true}],
  },
  {
    title: 'One answer',
    text: 'It merges the results into one response. If a provider fails, its fields come back null with `PROVIDER_ERROR`, and the others still return, except where a null in a non-null field makes a parent they share null too. OpenNDX keeps no copy of the data.',
    nodes: ['oe', 'app'],
    beats: [{work: ['oe']}, {travel: ['query'], back: true}],
  },
];

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface NodeDrawing {
  box: Box;
  label: string;
  detail?: string;
  /** The label is an abbreviation, drawn large. */
  big?: boolean;
}

export interface Layout {
  width: number;
  height: number;
  /** The panel behind OpenNDX's components, and where its caption goes. */
  panel: Box;
  panelCaption: {x: number; y: number};
  providersCaption: {x: number; y: number};
  nodes: Record<NodeId, NodeDrawing>;
  paths: Record<PathId, string>;
}

/**
 * The drawings: `wide` beside the steps, and `tall` above them on a phone.
 * The providers are the walkthrough's two samples (dev/README.md): the
 * Identity Registry, a REST service behind a data integrator, and the Civil
 * Registry, which serves GraphQL itself.
 */
export const LAYOUTS: Record<'wide' | 'tall', Layout> = {
  wide: {
    width: 680,
    height: 456,
    panel: {x: 222, y: 8, w: 196, h: 440},
    panelCaption: {x: 320, y: 440},
    providersCaption: {x: 594, y: 76},
    nodes: {
      app: {box: {x: 12, y: 176, w: 124, h: 84}, label: 'Consumer app'},
      owner: {box: {x: 12, y: 336, w: 124, h: 84}, label: 'Data owner', detail: 'Consent Portal'},
      pdp: {box: {x: 240, y: 24, w: 160, h: 76}, label: 'PDP', detail: 'Policy Decision Point', big: true},
      oe: {box: {x: 240, y: 172, w: 160, h: 92}, label: 'OE', detail: 'Orchestration Engine', big: true},
      ce: {box: {x: 240, y: 340, w: 160, h: 76}, label: 'CE', detail: 'Consent Engine', big: true},
      identity: {box: {x: 520, y: 92, w: 148, h: 84}, label: 'Identity Registry', detail: 'via a data integrator'},
      civil: {box: {x: 520, y: 264, w: 148, h: 84}, label: 'Civil Registry', detail: 'GraphQL'},
    },
    paths: {
      query: 'M136 218H240',
      pdp: 'M320 172V100',
      ce: 'M320 264V340',
      owner: 'M240 378H136',
      identity: 'M400 210C460 210 460 134 520 134',
      civil: 'M400 226C460 226 460 306 520 306',
    },
  },
  tall: {
    width: 400,
    height: 520,
    panel: {x: 8, y: 120, w: 384, h: 224},
    panelCaption: {x: 200, y: 332},
    providersCaption: {x: 200, y: 414},
    nodes: {
      app: {box: {x: 16, y: 12, w: 168, h: 64}, label: 'Consumer app'},
      owner: {box: {x: 216, y: 12, w: 168, h: 64}, label: 'Data owner', detail: 'Consent Portal'},
      pdp: {box: {x: 20, y: 160, w: 96, h: 64}, label: 'PDP', big: true},
      oe: {box: {x: 146, y: 144, w: 108, h: 96}, label: 'OE', big: true},
      ce: {box: {x: 284, y: 160, w: 96, h: 64}, label: 'CE', big: true},
      identity: {box: {x: 16, y: 428, w: 176, h: 76}, label: 'Identity Registry', detail: 'via a data integrator'},
      civil: {box: {x: 208, y: 428, w: 176, h: 76}, label: 'Civil Registry', detail: 'GraphQL'},
    },
    paths: {
      query: 'M100 76C100 112 200 108 200 144',
      pdp: 'M146 192H116',
      ce: 'M254 192H284',
      owner: 'M332 160C332 120 300 116 300 76',
      identity: 'M200 240C200 340 104 336 104 428',
      civil: 'M200 240C200 340 296 336 296 428',
    },
  },
};

/** What the drawing shows, for screen readers. */
export const SUMMARY =
  'One query through OpenNDX: the consumer app sends one query to the Orchestration Engine, which asks the Policy Decision Point about each field and, for fields that need consent, the Consent Engine. It then fetches the fields from each provider in parallel and returns one merged answer.';

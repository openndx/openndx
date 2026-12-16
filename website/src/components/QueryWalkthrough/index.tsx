/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The home page's walkthrough of one query: a drawing of OpenNDX that lights
// up step by step, beside the steps. It plays while it's on screen, unless the
// reader prefers less motion, and a reader can pause it or pick a step.

import Link from '@docusaurus/Link';
import {useEffect, useId, useRef, useState} from 'react';
import type {ReactNode} from 'react';
import type {HomeLink} from '../../lib/home.ts';
import TextWithCode from '../TextWithCode';
import {LAYOUTS, OPENNDX_NODES, STEPS, SUMMARY} from './steps.ts';
import type {Beat, Box, Layout, NodeDrawing, NodeId, PathId, Step} from './steps.ts';
import styles from './styles.module.css';

/** How long a token takes along a path, and a node works on the query, while playing. */
const TRAVEL_MS = 700;
const WORK_MS = 900;
/** The pause after a step's last beat, before the next step shows. */
const PAUSE_MS = 300;

/** When each of a step's beats starts while playing, and how long the step shows. */
function timeline(step: Step): {beats: {beat: Beat; at: number}[]; ms: number} {
  let at = 0;
  const beats = step.beats.map((beat) => {
    const start = at;
    at += 'travel' in beat ? TRAVEL_MS : WORK_MS;
    return {beat, at: start};
  });
  return {beats, ms: at + PAUSE_MS};
}

export default function QueryWalkthrough({howItWorks}: {howItWorks?: HomeLink}): ReactNode {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const pausedByReader = useRef(false);
  const playedByReader = useRef(false);
  const lessMotion = useRef(false);
  const stage = useRef<HTMLDivElement>(null);

  // Start once half of the drawing is on screen, unless the reader prefers
  // less motion or has paused it. The drawing, not the whole walkthrough: on a
  // small phone the steps under it make the walkthrough more than twice the
  // screen's height, so half of it never fits. A reader who turns on reduced motion
  // later stops the automatic playback, but not playback they started with Play.
  useEffect(() => {
    const element = stage.current;
    if (!element) {
      return undefined;
    }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    lessMotion.current = motion.matches;
    const onMotionChange = (event: MediaQueryListEvent): void => {
      lessMotion.current = event.matches;
      if (event.matches && !playedByReader.current) {
        setPlaying(false);
      }
    };
    motion.addEventListener('change', onMotionChange);
    const observer = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.isIntersecting);
        if (entry.isIntersecting && !lessMotion.current && !pausedByReader.current) {
          setPlaying(true);
        }
      },
      {threshold: 0.5},
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', onMotionChange);
    };
  }, []);

  useEffect(() => {
    if (!playing || !onScreen) {
      return undefined;
    }
    const timer = window.setTimeout(() => setStep((current) => (current + 1) % STEPS.length), timeline(STEPS[step]).ms);
    return () => window.clearTimeout(timer);
  }, [playing, onScreen, step]);

  const pick = (index: number): void => {
    pausedByReader.current = true;
    playedByReader.current = false;
    setPlaying(false);
    setStep(index);
  };
  const toggle = (): void => {
    pausedByReader.current = playing;
    playedByReader.current = !playing;
    setPlaying(!playing);
  };
  const moving = playing && onScreen;

  return (
    <div className={styles.walkthrough}>
      <div ref={stage} className={styles.stage}>
        <Drawing layout={LAYOUTS.wide} step={STEPS[step]} moving={moving} className={styles.wide} />
        <Drawing layout={LAYOUTS.tall} step={STEPS[step]} moving={moving} className={styles.tall} />
      </div>
      <div>
        <ol className={styles.steps}>
          {STEPS.map((item, index) => (
            <li key={item.title}>
              <button type="button" aria-current={index === step ? 'step' : undefined} onClick={() => pick(index)}>
                <span className={styles.number}>{index + 1}</span>
                <span className={styles.title}>{item.title}</span>
                <span className={styles.text}><TextWithCode text={item.text} /></span>
              </button>
            </li>
          ))}
        </ol>
        <div className={styles.controls}>
          <button type="button" className={styles.play} onClick={toggle}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <span className={styles.note}>Pick a step to see it on its own.</span>
        </div>
        {howItWorks && (
          <Link className={styles.more} to={howItWorks.href}>
            {howItWorks.label}
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * The drawing at one step. While it plays, the step's beats run in turn:
 * tokens travel the lit paths, and a ring pulses round each node while it
 * works on the query. Paused, nothing moves: each lit path has an arrowhead at
 * each end a token travels to, and a ring stays round each node that works.
 */
function Drawing({layout, step, moving, className}: {layout: Layout; step: Step; moving: boolean; className: string}): ReactNode {
  // The page has two drawings, so each needs its own ids.
  const id = useId();
  const arrow = `${id}-arrow`;
  const pathId = (path: PathId): string => `${id}-${path}`;
  const out = new Set<PathId>();
  const back = new Set<PathId>();
  const working = new Set<NodeId>();
  for (const beat of step.beats) {
    if ('travel' in beat) {
      for (const path of beat.travel) {
        (beat.back ? back : out).add(path);
      }
    } else {
      for (const node of beat.work) {
        working.add(node);
      }
    }
  }
  const beats = useRef<SVGGElement>(null);

  // SVG animations run on the page's clock, so a step's beats wait for this to
  // start them, each at its time, when the step shows. Not for a reader who
  // prefers less motion: the styles then show the step's rings, and no tokens.
  useEffect(() => {
    if (!moving || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    beats.current?.querySelectorAll<SVGAnimationElement>('[data-at]').forEach((animation) => {
      animation.beginElementAt(Number(animation.dataset.at) / 1000);
    });
  }, [step, moving]);

  return (
    <svg className={className} viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label={SUMMARY}>
      <defs>
        <marker id={arrow} viewBox="0 0 10 10" refX={10} refY={5} markerWidth={4} markerHeight={4} orient="auto-start-reverse">
          <path className={styles.arrow} d="M0 0L10 5L0 10z" />
        </marker>
      </defs>
      <rect className={styles.panel} x={layout.panel.x} y={layout.panel.y} width={layout.panel.w} height={layout.panel.h} rx={18} />
      <text className={styles.caption} x={layout.panelCaption.x} y={layout.panelCaption.y} textAnchor="middle">
        OPENNDX
      </text>
      <text className={styles.caption} x={layout.providersCaption.x} y={layout.providersCaption.y} textAnchor="middle">
        PROVIDERS
      </text>
      {(Object.entries(layout.paths) as [PathId, string][]).map(([path, d]) => (
        // A path is drawn towards the box it leads to, so travel back points at its start.
        <path
          key={path}
          id={pathId(path)}
          d={d}
          className={classes(styles.path, (out.has(path) || back.has(path)) && styles.on)}
          markerEnd={out.has(path) ? `url(#${arrow})` : undefined}
          markerStart={back.has(path) ? `url(#${arrow})` : undefined}
        />
      ))}
      {(Object.entries(layout.nodes) as [NodeId, NodeDrawing][]).map(([node, drawing]) => (
        <NodeBox key={node} node={drawing} openndx={OPENNDX_NODES.has(node)} on={step.nodes.includes(node)} />
      ))}
      {moving ? (
        // Keyed by the step, so its beats are new elements that haven't run yet.
        <g ref={beats} key={step.title}>
          {timeline(step).beats.map(({beat, at}, index) =>
            'travel' in beat
              ? beat.travel.map((path) => <Token key={`${index}-${path}`} href={`#${pathId(path)}`} at={at} back={beat.back} />)
              : beat.work.map((node) => <Ring key={`${index}-${node}`} box={layout.nodes[node].box} at={at} />),
          )}
        </g>
      ) : (
        [...working].map((node) => <Ring key={node} box={layout.nodes[node].box} />)
      )}
    </svg>
  );
}

/** A token's trip along one path, shown only while it travels. */
function Token({href, at, back}: {href: string; at: number; back?: boolean}): ReactNode {
  const dur = `${TRAVEL_MS}ms`;
  return (
    <circle className={styles.token} r={6} opacity={0}>
      <set attributeName="opacity" to="1" begin="indefinite" dur={dur} data-at={at} />
      <animateMotion begin="indefinite" dur={dur} data-at={at} fill="freeze" calcMode="linear" keyTimes="0;1" keyPoints={back ? '1;0' : '0;1'}>
        <mpath href={href} />
      </animateMotion>
    </circle>
  );
}

/** The ring round a node that works on the query: for its beat, pulsing, when given a time; otherwise it stays. */
function Ring({box, at}: {box: Box; at?: number}): ReactNode {
  const dur = `${WORK_MS}ms`;
  return (
    <rect className={styles.ring} x={box.x - 7} y={box.y - 7} width={box.w + 14} height={box.h + 14} rx={17} visibility={at === undefined ? undefined : 'hidden'}>
      {at !== undefined && (
        <>
          <set attributeName="visibility" to="visible" begin="indefinite" dur={dur} data-at={at} />
          <animate attributeName="stroke-opacity" values="1;0.3;1" begin="indefinite" dur={dur} data-at={at} />
        </>
      )}
    </rect>
  );
}

function NodeBox({node, openndx, on}: {node: NodeDrawing; openndx: boolean; on: boolean}): ReactNode {
  const {x, y, w, h} = node.box;
  const centre = x + w / 2;
  const middle = y + h / 2;
  // Baselines: one line sits in the middle, two lines straddle it.
  const labelY = node.detail ? middle + (node.big ? 2 : -2) : middle + (node.big ? 9 : 5);
  return (
    <g className={classes(styles.node, openndx ? styles.openndx : styles.party, on && styles.on)}>
      <rect x={x} y={y} width={w} height={h} rx={12} />
      <text className={node.big ? styles.big : styles.label} x={centre} y={labelY} textAnchor="middle">
        {node.label}
      </text>
      {node.detail && (
        <text className={styles.detail} x={centre} y={labelY + (node.big ? 22 : 18)} textAnchor="middle">
          {node.detail}
        </text>
      )}
    </g>
  );
}

function classes(...names: (string | false | undefined)[]): string {
  return names.filter(Boolean).join(' ');
}

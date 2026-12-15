/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The home page's walkthrough of one query: a drawing of OpenNDX that lights
// up step by step, beside the steps. It plays while it's on screen, unless the
// reader prefers less motion, and a reader can pause it or pick a step.

import Link from '@docusaurus/Link';
import {useEffect, useRef, useState} from 'react';
import type {ReactNode} from 'react';
import {LAYOUTS, OPENNDX_NODES, STEPS, SUMMARY} from './steps.ts';
import type {Layout, NodeDrawing, NodeId, PathId, Step} from './steps.ts';
import styles from './styles.module.css';

/** How long each step shows while playing. */
const STEP_MS = 4500;

export default function QueryWalkthrough({howItWorks}: {howItWorks: string}): ReactNode {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const pausedByReader = useRef(false);
  const root = useRef<HTMLDivElement>(null);

  // Start once half of it is on screen, unless the reader prefers less motion
  // or has paused it.
  useEffect(() => {
    const element = root.current;
    if (!element) {
      return undefined;
    }
    const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.isIntersecting);
        if (entry.isIntersecting && !lessMotion && !pausedByReader.current) {
          setPlaying(true);
        }
      },
      {threshold: 0.5},
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !onScreen) {
      return undefined;
    }
    const timer = window.setTimeout(() => setStep((current) => (current + 1) % STEPS.length), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [playing, onScreen, step]);

  const pick = (index: number): void => {
    pausedByReader.current = true;
    setPlaying(false);
    setStep(index);
  };
  const toggle = (): void => {
    pausedByReader.current = playing;
    setPlaying(!playing);
  };

  return (
    <div ref={root} className={styles.walkthrough}>
      <div className={styles.stage}>
        <Drawing layout={LAYOUTS.wide} step={STEPS[step]} className={styles.wide} />
        <Drawing layout={LAYOUTS.tall} step={STEPS[step]} className={styles.tall} />
      </div>
      <div>
        <ol className={styles.steps}>
          {STEPS.map((item, index) => (
            <li key={item.title}>
              <button type="button" aria-current={index === step ? 'step' : undefined} onClick={() => pick(index)}>
                <span className={styles.number}>{index + 1}</span>
                <span className={styles.title}>{item.title}</span>
                <span className={styles.text}>{withCode(item.text)}</span>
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
        <Link className={styles.more} to={howItWorks}>
          How the Orchestration Engine answers a query
        </Link>
      </div>
    </div>
  );
}

function Drawing({layout, step, className}: {layout: Layout; step: Step; className: string}): ReactNode {
  return (
    <svg className={className} viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label={SUMMARY}>
      <rect className={styles.panel} x={layout.panel.x} y={layout.panel.y} width={layout.panel.w} height={layout.panel.h} rx={18} />
      <text className={styles.caption} x={layout.panelCaption.x} y={layout.panelCaption.y} textAnchor="middle">
        OPENNDX
      </text>
      <text className={styles.caption} x={layout.providersCaption.x} y={layout.providersCaption.y} textAnchor="middle">
        PROVIDERS
      </text>
      {(Object.entries(layout.paths) as [PathId, string][]).map(([id, d]) => (
        <path key={id} d={d} className={classes(styles.path, step.paths.includes(id) && styles.on, step.back && styles.back)} />
      ))}
      {(Object.entries(layout.nodes) as [NodeId, NodeDrawing][]).map(([id, node]) => (
        <NodeBox key={id} node={node} openndx={OPENNDX_NODES.has(id)} on={step.nodes.includes(id)} />
      ))}
    </svg>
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

/** Text with each part in backticks shown as code. */
function withCode(text: string): ReactNode[] {
  return text.split('`').map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part));
}

function classes(...names: (string | false | undefined)[]): string {
  return names.filter(Boolean).join(' ');
}

/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The home page: the project's name and tagline, under the Lanka Software
// Foundation's name, a walkthrough of one query, then a card per section of
// the documentation index (src/lib/home.ts), from the version served at the
// root.

import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Heading from '@theme/Heading';
import Layout from '@theme/Layout';
import type {ReactNode} from 'react';
import QueryWalkthrough from '../components/QueryWalkthrough';
import type {HomeLink, HomeSection} from '../lib/home.ts';
import styles from './index.module.css';

interface HomeData {
  sections: HomeSection[];
  start?: HomeLink;
  overview: string;
  /** "How it works" in the Orchestration Engine's README. */
  howItWorks: string;
}

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  const {sections, start, overview, howItWorks} = siteConfig.customFields?.home as HomeData;
  return (
    <Layout description={siteConfig.tagline}>
      <header className={styles.hero}>
        <div className="container">
          <p className={styles.eyebrow}>Lanka Software Foundation</p>
          <Heading as="h1" className={styles.title}>
            {siteConfig.title}
          </Heading>
          <p className={styles.tagline}>{siteConfig.tagline}</p>
          <div className={styles.actions}>
            {start && (
              <Link className="button button--primary button--lg" to={start.href}>
                Get started
              </Link>
            )}
            <Link className={`button button--lg ${styles.ghost}`} to={overview}>
              Overview
            </Link>
          </div>
        </div>
      </header>
      <main className={styles.main}>
        <section className={styles.walkthrough}>
          <div className="container">
            <Heading as="h2" className={styles.sectionTitle}>
              One query, step by step
            </Heading>
            <QueryWalkthrough howItWorks={howItWorks} />
          </div>
        </section>
        <div className={`container margin-vert--xl ${styles.cards}`}>
          {sections.map((section) => (
            <section key={section.title} className={styles.card}>
              <Heading as="h2" className={styles.cardTitle}>
                {section.title}
              </Heading>
              <ul className={styles.cardLinks}>
                {section.links.map((link) => (
                  <li key={`${link.href} ${link.label}`}>
                    <Link to={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </Layout>
  );
}

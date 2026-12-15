/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The footer's layout: a brand column, with the footer's logo when the config
// has one and the site's name otherwise, above its tagline; then the config's
// link columns; then the copyright, under a divider. The content comes from
// docusaurus.config.ts; this only lays it out. The footer takes the page's
// colours in both colour modes (custom.css), so it doesn't read the config's
// footer style.

import {ThemeClassNames} from '@docusaurus/theme-common';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import type {Props} from '@theme/Footer/Layout';
import type {ReactNode} from 'react';
import styles from './styles.module.css';

export default function FooterLayout({links, logo, copyright}: Props): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  return (
    <footer className={`${ThemeClassNames.layout.footer.container} footer`}>
      <div className="container container-fluid">
        <div className={styles.columns}>
          <div className={styles.brand}>
            {logo || <p className={styles.name}>{siteConfig.title}</p>}
            <p className={styles.tagline}>{siteConfig.tagline}</p>
          </div>
          {links}
        </div>
        {copyright && <div className={styles.bottom}>{copyright}</div>}
      </div>
    </footer>
  );
}

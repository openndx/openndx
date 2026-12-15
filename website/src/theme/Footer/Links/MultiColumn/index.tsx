/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The footer's link columns, each a title over its links. They stay side by
// side at every width, three across or two on a phone, so the footer stays
// short on small screens; the theme's own columns stack below 997 px.

import {ThemeClassNames} from '@docusaurus/theme-common';
import LinkItem from '@theme/Footer/LinkItem';
import type {Props} from '@theme/Footer/Links/MultiColumn';
import type {ReactNode} from 'react';
import styles from './styles.module.css';

type Item = Props['columns'][number]['items'][number];

function ColumnItem({item}: {item: Item}): ReactNode {
  if (item.html) {
    // The HTML comes from docusaurus.config.ts, as in the theme's own footer.
    return <li className={['footer__item', item.className].filter(Boolean).join(' ')} dangerouslySetInnerHTML={{__html: item.html}} />;
  }
  return (
    <li className="footer__item">
      <LinkItem item={item} />
    </li>
  );
}

export default function FooterLinksMultiColumn({columns}: Props): ReactNode {
  return (
    <div className={styles.columns}>
      {columns.map((column, i) => (
        <div key={i} className={[ThemeClassNames.layout.footer.column, column.className].filter(Boolean).join(' ')}>
          <div className={`footer__title ${styles.title}`}>{column.title}</div>
          <ul className="footer__items clean-list">
            {column.items.map((item, j) => (
              <ColumnItem key={j} item={item} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The cards of a category's landing page, such as the Community tab's. A card
// shows the description the index gives its item, which the sidebar passes in
// customProps (src/lib/sidebar.ts), in full. Without one, a doc's card shows
// the page's first line, which is a heading on some pages ("Supported
// Versions"), and a link's card shows nothing. Docusaurus lists DocCardList as
// safe to wrap.

import type {PropSidebarItem} from '@docusaurus/plugin-content-docs';
import type {WrapperProps} from '@docusaurus/types';
import DocCardList from '@theme-original/DocCardList';
import type DocCardListType from '@theme/DocCardList';
import type {ReactNode} from 'react';
import styles from './styles.module.css';

type Props = WrapperProps<typeof DocCardListType>;

function withIndexDescription(item: PropSidebarItem): PropSidebarItem {
  const description = item.customProps?.description;
  return item.type !== 'html' && typeof description === 'string' ? {...item, description} : item;
}

export default function DocCardListWrapper(props: Props): ReactNode {
  const className = [props.className, styles.cards].filter(Boolean).join(' ');
  return <DocCardList {...props} className={className} items={props.items?.map(withIndexDescription)} />;
}

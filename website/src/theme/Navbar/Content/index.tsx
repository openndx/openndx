/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The navbar in Infima's three parts: the logo on the left, the tabs (the
// config's left items) in the centre, and the config's right items, the colour
// mode toggle and the search on the right. Below 997 px Infima hides the items,
// and the tabs are in the mobile sidebar.
//
// Docusaurus doesn't list this component as safe to swizzle, and it uses the
// theme's internal API (@docusaurus/theme-common/internal), which can change
// in any release. On each Docusaurus upgrade, compare it with the theme's own
// Navbar/Content.

import {ErrorCauseBoundary, ThemeClassNames, useThemeConfig} from '@docusaurus/theme-common';
import {splitNavbarItems, useNavbarMobileSidebar} from '@docusaurus/theme-common/internal';
import NavbarColorModeToggle from '@theme/Navbar/ColorModeToggle';
import NavbarLogo from '@theme/Navbar/Logo';
import NavbarMobileSidebarToggle from '@theme/Navbar/MobileSidebar/Toggle';
import NavbarSearch from '@theme/Navbar/Search';
import NavbarItem, {type Props as NavbarItemConfig} from '@theme/NavbarItem';
import SearchBar from '@theme/SearchBar';
import type {ReactNode} from 'react';
import styles from './styles.module.css';

function NavbarItems({items}: {items: NavbarItemConfig[]}): ReactNode {
  return items.map((item, i) => (
    <ErrorCauseBoundary
      key={i}
      onError={(error) =>
        new Error(`A navbar item failed to render. Check this item of themeConfig.navbar.items in docusaurus.config.ts:\n${JSON.stringify(item, null, 2)}`, {
          cause: error,
        })
      }>
      <NavbarItem {...item} />
    </ErrorCauseBoundary>
  ));
}

export default function NavbarContent(): ReactNode {
  const mobileSidebar = useNavbarMobileSidebar();
  // The theme config types its items loosely; the theme's own component casts them the same way.
  const items = useThemeConfig().navbar.items as NavbarItemConfig[];
  const [tabs, rightItems] = splitNavbarItems(items);
  const hasSearchItem = items.some((item) => item.type === 'search');
  return (
    <div className="navbar__inner">
      <div className={`${ThemeClassNames.layout.navbar.containerLeft} navbar__items`}>
        {!mobileSidebar.disabled && <NavbarMobileSidebarToggle />}
        <NavbarLogo />
      </div>
      <div className="navbar__items navbar__items--center">
        <NavbarItems items={tabs} />
      </div>
      <div className={`${ThemeClassNames.layout.navbar.containerRight} navbar__items navbar__items--right`}>
        <NavbarItems items={rightItems} />
        <NavbarColorModeToggle className={styles.colorModeToggle} />
        {!hasSearchItem && (
          <NavbarSearch>
            <SearchBar />
          </NavbarSearch>
        )}
      </div>
    </div>
  );
}

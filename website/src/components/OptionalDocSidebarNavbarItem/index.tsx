/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// A docSidebar navbar item that shows only when a version the navbar can link
// to has its sidebar. Docusaurus looks for a navbar item's sidebar in the
// page's version, the reader's preferred version and the latest one, and fails
// the page when none of them has it: the APIs tab, on the pages of a release
// whose docs have no API pages.

import {useDocsVersionCandidates} from '@docusaurus/plugin-content-docs/client';
import DocSidebarNavbarItem from '@theme/NavbarItem/DocSidebarNavbarItem';
import type {Props} from '@theme/NavbarItem/DocSidebarNavbarItem';
import type {ReactNode} from 'react';

export default function OptionalDocSidebarNavbarItem(props: Props): ReactNode {
  const versions = useDocsVersionCandidates(props.docsPluginId);
  const hasSidebar = versions.some((version) => version.sidebars?.[props.sidebarId]);
  return hasSidebar ? <DocSidebarNavbarItem {...props} /> : null;
}

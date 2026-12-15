/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The components a docs page can show: Docusaurus's own, and the site's, which
// a page names with a marker comment (src/lib/siteComponents.ts). A name the
// markers use but this map lacks fails the build.

import MDXComponents from '@theme-original/MDXComponents';
import ApiReference from '../components/ApiReference';
import FieldAccessExplorer from '../components/FieldAccessExplorer';

export default {
  ...MDXComponents,
  ApiReference,
  FieldAccessExplorer,
};

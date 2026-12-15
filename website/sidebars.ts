/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The sidebars of the current docs (main), built from the documentation
// index. scripts/generate-versions.ts builds each released version's the same
// way, from that release's index.

import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';
import {buildSidebars} from './src/lib/sidebar.ts';
import {docsVersions, readCurrentIndex, urlsOf} from './src/lib/versions.ts';

const sidebars: SidebarsConfig = buildSidebars(readCurrentIndex().sections, urlsOf(docsVersions().get('current')!));

export default sidebars;

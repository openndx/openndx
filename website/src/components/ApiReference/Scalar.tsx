/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// Scalar's API reference, in a module of its own so that only an API page
// loads its script and stylesheet: index.tsx imports it lazily.

import {useColorMode} from '@docusaurus/theme-common';
import {ApiReferenceReact} from '@scalar/api-reference-react';
import '@scalar/api-reference-react/style.css';
import type {ReactNode} from 'react';

export default function Scalar({spec}: {spec: string}): ReactNode {
  const {colorMode} = useColorMode();
  return (
    <ApiReferenceReact
      configuration={{
        content: spec,
        // The page keeps the site's sidebar, so the reference has none of its own.
        layout: 'classic',
        // Scalar renders a long reference as the reader scrolls, so the
        // browser's find misses what's further down, and Scalar's own search
        // finds any operation. The site's search has mod+k, so Scalar's takes
        // mod+j.
        searchHotKey: 'j',
        // Every tag starts open, so scrolling shows every operation.
        defaultOpenAllTags: true,
        // The site's colours, fonts and colour mode: see styles.module.css.
        theme: 'none',
        withDefaultFonts: false,
        forceDarkModeState: colorMode,
        hideDarkModeToggle: true,
        // Nothing that calls Scalar's services: its developer tools, its hosted
        // client, its AI agent, its MCP tools or its telemetry.
        showDeveloperTools: 'never',
        hideClientButton: true,
        agent: {disabled: true},
        mcp: {disabled: true},
        telemetry: false,
      }}
    />
  );
}

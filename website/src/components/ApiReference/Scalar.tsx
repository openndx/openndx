/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// Scalar's API reference, in a module of its own so that only an API page
// loads its script and stylesheet: index.tsx imports it lazily.

import {ApiReferenceReact} from '@scalar/api-reference-react';
import '@scalar/api-reference-react/style.css';
import type {ReactNode} from 'react';
import {SITE_THEME} from './theme';

// The site's theme, added through Scalar's plugin API. With a plugin's theme
// active and the integration set to Docusaurus, Scalar watches the page's
// data-theme attribute, so it follows the site's colour mode as the reader
// switches it.
const sitePlugin = () => ({name: 'openndx-site', extensions: [], themes: [SITE_THEME]});

export default function Scalar({spec}: {spec: string}): ReactNode {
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
        // The site's colours and fonts (theme.ts), in the site's colour mode.
        _integration: 'docusaurus',
        plugins: [sitePlugin],
        theme: SITE_THEME.slug,
        withDefaultFonts: false,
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

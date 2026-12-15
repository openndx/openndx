/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

/**
 * The site's colours and fonts as a Scalar theme. Its variables take the
 * site's, which follow the site's colour mode, so Scalar's light and dark modes
 * share them. They sit on Scalar's root, .scalar-app, rather than on the
 * .light-mode and .dark-mode classes Scalar puts on the page's body: Scalar
 * sets its default colours on those classes in a layer that out-ranks its
 * themes' layer, and the root's own variables win over the ones it would
 * inherit from the body.
 */
export const SITE_THEME = {
  slug: 'openndx-site',
  name: 'OpenNDX docs site',
  theme: `
.scalar-app {
  --scalar-font: var(--ifm-font-family-base);
  --scalar-font-code: var(--ifm-font-family-monospace);
  --scalar-radius: 8px;
  --scalar-color-1: var(--ifm-heading-color);
  --scalar-color-2: var(--ifm-color-content);
  --scalar-color-3: var(--ifm-color-content-secondary);
  --scalar-color-accent: var(--ifm-color-primary);
  --scalar-background-1: var(--ifm-background-color);
  --scalar-background-2: var(--ifm-color-emphasis-100);
  --scalar-background-3: var(--ifm-color-emphasis-200);
  --scalar-background-accent: color-mix(in srgb, var(--ifm-color-primary) 10%, var(--ifm-background-color));
  --scalar-border-color: var(--ifm-color-emphasis-300);
}
`,
};

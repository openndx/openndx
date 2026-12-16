/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// The OpenNDX documentation site. Its pages are the repository's Markdown
// files, read where they are: the documentation index, docs/README.md, lists
// them, and its sections are the sidebars and the home page's cards. Each
// release line's docs come from its newest release tag
// (scripts/generate-versions.ts), and main's are served beside them.

import type * as Preset from '@docusaurus/preset-classic';
import type {Config} from '@docusaurus/types';
import {themes as prismThemes} from 'prism-react-renderer';
import {SOURCE as WALKTHROUGH_SOURCE} from './src/components/QueryWalkthrough/steps.ts';
import {homeSections} from './src/lib/home.ts';
import type {HomeData} from './src/lib/home.ts';
import {linkTo, urlOf} from './src/lib/docsIndex.ts';
import {githubUrl, ORGANIZATION, OVERVIEW_PATH, pagePathOf, PROJECT, REPOSITORY_URL, slugOf} from './src/lib/site.ts';
import {apiPagesIn, communityPagesIn, docsVersions, includedFiles, locateDoc, readIndex, readVersionsMeta, rootVersion, urlsOf} from './src/lib/versions.ts';
import repoLinks from './src/remark/repoLinks.ts';
import siteComponents from './src/remark/siteComponents.ts';

const {latestRelease, versions: released} = readVersionsMeta();
const latest = released[0];

// The home page shows the docs of the version served at the root.
const root = rootVersion();
const rootUrls = urlsOf(root);
const rootIndex = readIndex(root);
const home = homeSections(rootIndex.sections, rootUrls);
// The first link of the index's first section. The home page's and the
// footer's "Get started" links open it.
const start = home[0]?.links[0];
const [firstApiPage] = apiPagesIn(root);
// The section the walkthrough restates, as the index links it.
const howItWorks = linkTo(rootIndex, WALKTHROUGH_SOURCE);

/** A footer link: a path of the site opens in it, and any other URL as a link out. */
function footerLink(label: string, url: string): {label: string; to: string} | {label: string; href: string} {
  return url.startsWith('/') ? {label, to: url} : {label, href: url};
}

// Mermaid diagrams use the draw.io diagrams' fonts, so both kinds look alike.
// Mermaid sizes each box by measuring its label before it renders, and a font
// installed on the reader's machine is there to measure; the site's web font
// may still be loading.
const DIAGRAM_FONT = 'Inter, Helvetica, Arial, sans-serif';

const config: Config = {
  title: 'OpenNDX',
  tagline:
    "One query to the data that organizations hold, with the consumer's access checked and the data owner's consent obtained where required.",
  // OpenNDX's logo, as LSF's website shows it (static/img). The favicon and the
  // dark mode logo put it on a white tile, since its navy parts need a light
  // background.
  favicon: 'img/favicon.png',
  url: `https://${ORGANIZATION}.github.io`,
  baseUrl: `/${PROJECT}/`,
  // GitHub Pages redirects a folder's URL without the slash to the one with it.
  trailingSlash: true,
  organizationName: ORGANIZATION,
  projectName: PROJECT,

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  onDuplicateRoutes: 'throw',

  future: {
    v4: true,
    // The bundler's persistent cache keys a compiled page by its own file, but
    // a page's links also depend on docs/README.md, which decides the other
    // pages: with the cache, a change to the index leaves stale links.
    faster: {rspackPersistentCache: false},
  },

  i18n: {defaultLocale: 'en', locales: ['en']},

  markdown: {
    // .md files are CommonMark with GitHub's extensions, as GitHub renders
    // them, not MDX.
    format: 'detect',
    mermaid: true,
    hooks: {onBrokenMarkdownLinks: 'throw'},
    // The docs have no front matter of their own: a page's URL comes from its
    // repository path, and every page shows a sidebar: an API page the APIs
    // tab's, a page of the index's Community section the Community tab's, and
    // any other the docs'.
    parseFrontMatter: async (params) => {
      const result = await params.defaultParseFrontMatter(params);
      const doc = locateDoc(params.filePath);
      if (doc) {
        result.frontMatter.slug ??= slugOf(doc.repoPath);
        result.frontMatter.displayed_sidebar ??= apiPagesIn(doc.version).has(doc.repoPath)
          ? 'apis'
          : communityPagesIn(doc.version).has(doc.repoPath)
            ? 'community'
            : 'docs';
        // The docs plugin reads every version's pages from each version's
        // folder; a page of another version only is left out of this one.
        if (!doc.version.pages.has(doc.repoPath)) {
          result.frontMatter.draft = true;
        }
      }
      return result;
    },
  },

  presets: [
    [
      'classic',
      {
        docs: false,
        blog: false,
        // The home page only. Markdown under the repository root is the docs
        // plugin's.
        pages: {include: ['**/*.tsx']},
        theme: {customCss: './src/css/custom.css'},
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    [
      './src/plugins/repoDocs.ts',
      {
        path: '..',
        routeBasePath: '/',
        include: includedFiles(),
        sidebarPath: './sidebars.ts',
        tags: false,
        numberPrefixParser: false,
        beforeDefaultRemarkPlugins: [repoLinks, siteComponents],
        editUrl: ({version, docPath}: {version: string; docPath: string}) =>
          version === 'current' ? githubUrl(docsVersions().get('current')!.ref, docPath, 'edit') : undefined,
        // Each version's path is the base path versions.ts gives it, so the
        // routes and the links the site writes agree.
        lastVersion: root.name,
        versions: Object.fromEntries(
          [...docsVersions().values()].map((version) => [
            version.name,
            version.name === 'current'
              ? {path: version.base.slice(1), label: latest ? 'main (unreleased)' : 'main', banner: latest ? 'unreleased' : 'none'}
              : {path: version.base.slice(1), label: version.ref, banner: version.name === latest?.name ? 'none' : 'unmaintained'},
          ]),
        ),
      },
    ],
  ],

  themes: [
    '@docusaurus/theme-mermaid',
    [
      '@easyops-cn/docusaurus-search-local',
      {
        docsRouteBasePath: '/',
        indexBlog: false,
        indexPages: false,
        explicitSearchResultPath: true,
      },
    ],
  ],

  customFields: {
    home: {
      sections: home,
      start,
      overview: pagePathOf(root.base, OVERVIEW_PATH),
      howItWorks: howItWorks && {label: howItWorks.label, href: urlOf(howItWorks, rootUrls)},
    } satisfies HomeData,
  },

  themeConfig: {
    colorMode: {respectPrefersColorScheme: true},
    docs: {sidebar: {hideable: true}},
    // Until a release has docs on the site, the site has main's only.
    announcementBar:
      !latest && latestRelease
        ? {
            id: `main-only-${latestRelease}`,
            content: `These docs describe <code>main</code>. The docs of the latest release, ${latestRelease}, are <a href="${githubUrl(latestRelease, '', 'tree')}">on GitHub</a>.`,
            // Theme colours from custom.css, so the bar follows dark mode.
            backgroundColor: 'var(--site-notice-background)',
            textColor: 'var(--site-notice-color)',
            isCloseable: true,
          }
        : undefined,
    navbar: {
      title: 'OpenNDX',
      // The title beside the logo names the site, so the image has no alt text of its own.
      logo: {src: 'img/logo.png', srcDark: 'img/logo-dark.png', alt: ''},
      items: [
        {type: 'docSidebar', sidebarId: 'docs', position: 'left', label: 'Docs'},
        // A version whose docs have no API pages has no apis sidebar, so the
        // tab shows only where a version it can link to has one.
        {type: 'custom-optionalDocSidebar', sidebarId: 'apis', position: 'left', label: 'APIs'},
        {href: `${REPOSITORY_URL}/releases`, label: 'Releases', position: 'left'},
        // Likewise, a version whose index has no Community section has no
        // community sidebar.
        {type: 'custom-optionalDocSidebar', sidebarId: 'community', position: 'left', label: 'Community'},
        ...(latest ? [{type: 'docsVersionDropdown', position: 'right'} as const] : []),
        {href: REPOSITORY_URL, label: 'GitHub', position: 'right'},
      ],
    },
    // The footer's pages are the root version's.
    footer: {
      links: [
        {
          title: 'Docs',
          items: [
            ...(start ? [footerLink('Get started', start.href)] : []),
            footerLink('Architecture', pagePathOf(root.base, 'docs/ARCHITECTURE.md')),
            ...(firstApiPage ? [footerLink('APIs', pagePathOf(root.base, firstApiPage))] : []),
          ],
        },
        {
          title: 'Community',
          items: [
            footerLink('GitHub', REPOSITORY_URL),
            footerLink('Discussions', `${REPOSITORY_URL}/discussions`),
            footerLink('Issues', `${REPOSITORY_URL}/issues`),
          ],
        },
        {
          title: 'Project',
          items: [
            footerLink('Code of Conduct', pagePathOf(root.base, 'CODE_OF_CONDUCT.md')),
            footerLink('Security', pagePathOf(root.base, 'SECURITY.md')),
            footerLink('Privacy', pagePathOf(root.base, 'PRIVACY.md')),
            footerLink('License (Apache-2.0)', githubUrl(root.ref, 'LICENSE')),
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} <a href="https://opensource.lk">Lanka Software Foundation</a>`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.nightOwl,
      additionalLanguages: ['bash', 'powershell', 'nginx'],
    },
    mermaid: {
      theme: {light: 'neutral', dark: 'dark'},
      options: {
        fontFamily: DIAGRAM_FONT,
        // Mid-slate borders and lines read on light and dark backgrounds
        // alike, and match the borders of the draw.io diagrams' grey boxes.
        themeVariables: {
          fontSize: '14px',
          primaryBorderColor: '#64748b',
          nodeBorder: '#64748b',
          lineColor: '#64748b',
          actorBorder: '#64748b',
          signalColor: '#64748b',
        },
        flowchart: {nodeSpacing: 40, rankSpacing: 48, padding: 12},
        // Sequence diagrams have font settings of their own. Drawing each
        // participant once, closer together, keeps them narrow enough to read
        // without being scaled down. They don't wrap text: a diagram breaks
        // its own long lines, as GitHub needs too, and wrapping squeezes a
        // note over one participant into that participant's width.
        sequence: {
          actorFontFamily: DIAGRAM_FONT,
          messageFontFamily: DIAGRAM_FONT,
          noteFontFamily: DIAGRAM_FONT,
          actorFontSize: 14,
          messageFontSize: 14,
          noteFontSize: 13,
          actorMargin: 32,
          width: 120,
          height: 44,
          boxMargin: 8,
          noteMargin: 10,
          messageMargin: 32,
          mirrorActors: false,
        },
      },
    },
  } satisfies Preset.ThemeConfig,
};

export default config;

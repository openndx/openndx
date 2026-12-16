/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {githubUrl, pagePathOf, slugOf} from './site.ts';

describe('slugOf', () => {
  it('lowercases the path, turns underscores into hyphens and drops the extension', () => {
    assert.equal(slugOf('cmd/ce/CONSENT_LIFECYCLE.md'), '/cmd/ce/consent-lifecycle');
    assert.equal(slugOf('docs/ARCHITECTURE.md'), '/docs/architecture');
  });

  it('turns any other character a URL would read specially into a hyphen', () => {
    assert.equal(slugOf('dev/guide#one.md'), '/dev/guide-one');
    assert.equal(slugOf('dev/why?.md'), '/dev/why-');
    assert.equal(slugOf('docs/notes:v1.md'), '/docs/notes-v1');
    assert.equal(slugOf('docs/a b%20c.md'), '/docs/a-b-20c');
    assert.equal(slugOf('docs/v1.2/README.md'), '/docs/v1.2');
  });

  it("gives a README its folder's slug, and the project's README /overview", () => {
    assert.equal(slugOf('cmd/ce/README.md'), '/cmd/ce');
    assert.equal(slugOf('docs/README.md'), '/docs');
    assert.equal(slugOf('README.md'), '/overview');
  });
});

describe('pagePathOf', () => {
  it("puts the page under its version's base path, with the trailing slash", () => {
    assert.equal(pagePathOf('', 'cmd/oe/README.md'), '/cmd/oe/');
    assert.equal(pagePathOf('/next', 'cmd/oe/CONFIGURATION.md'), '/next/cmd/oe/configuration/');
    assert.equal(pagePathOf('/0.8', 'PRIVACY.md'), '/0.8/privacy/');
  });

  it("serves the overview under its version's base path", () => {
    assert.equal(pagePathOf('', 'README.md'), '/overview/');
    assert.equal(pagePathOf('/next', 'README.md'), '/next/overview/');
  });
});

describe('githubUrl', () => {
  it('links a file with blob and a folder with tree, at the ref', () => {
    assert.equal(githubUrl('main', 'cmd/oe/config.example.yaml'), 'https://github.com/openndx/openndx/blob/main/cmd/oe/config.example.yaml');
    assert.equal(githubUrl('v0.8.0', 'internal/oe', 'tree'), 'https://github.com/openndx/openndx/tree/v0.8.0/internal/oe');
  });

  it("links GitHub's editor for a file with edit", () => {
    assert.equal(githubUrl('main', 'docs/ARCHITECTURE.md', 'edit'), 'https://github.com/openndx/openndx/edit/main/docs/ARCHITECTURE.md');
  });

  it('escapes each part of the path, so a # or ? in a name stays in the path', () => {
    assert.equal(githubUrl('main', 'dev/config#sample.yaml'), 'https://github.com/openndx/openndx/blob/main/dev/config%23sample.yaml');
    assert.equal(githubUrl('main', 'dev/why?.md'), 'https://github.com/openndx/openndx/blob/main/dev/why%3F.md');
    assert.equal(githubUrl('main', 'docs/a b.md'), 'https://github.com/openndx/openndx/blob/main/docs/a%20b.md');
    assert.equal(githubUrl('main', '', 'tree'), 'https://github.com/openndx/openndx/tree/main/');
  });
});

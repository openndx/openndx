/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// Prints the repository files the working tree's docs show, one per line. The
// Docs Site workflow deploys a push to main only if it changes one of them or
// the site itself, and Docs CI checks a pull request that changes one.

import fs from 'node:fs';
import path from 'node:path';
import {parseDocsIndex} from '../src/lib/docsIndex.ts';
import {shownFilesOf} from '../src/lib/shownFiles.ts';
import {INDEX_PATH, REPO_ROOT} from '../src/lib/site.ts';

const read = (repoPath: string) => fs.readFileSync(path.join(REPO_ROOT, repoPath), 'utf8');
const files = shownFilesOf(parseDocsIndex(read(INDEX_PATH)), read);
process.stdout.write(`${files.map((file) => file.path).join('\n')}\n`);

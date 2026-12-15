/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// Prints the repository files main's docs show, one per line, for the Docs
// Site workflow, which deploys a push to main only if it changes one of them
// or the site itself.

import fs from 'node:fs';
import path from 'node:path';
import {parseDocsIndex} from '../src/lib/docsIndex.ts';
import {shownFilesOf} from '../src/lib/shownFiles.ts';
import {INDEX_PATH, REPO_ROOT} from '../src/lib/site.ts';

const read = (repoPath: string) => fs.readFileSync(path.join(REPO_ROOT, repoPath), 'utf8');
process.stdout.write(`${shownFilesOf(parseDocsIndex(read(INDEX_PATH)), read).join('\n')}\n`);

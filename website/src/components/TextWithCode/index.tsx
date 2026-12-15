/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import type {ReactNode} from 'react';
import {partsOf} from './parts.ts';

/** A text with its parts in backticks shown as code. */
export default function TextWithCode({text}: {text: string}): ReactNode {
  return partsOf(text).map((part, index) => (part.code ? <code key={index}>{part.text}</code> : part.text));
}

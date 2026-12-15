/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

/** A part of a text: plain, or code. */
export type TextPart = {code: boolean; text: string};

/**
 * Splits a text that marks its code with backticks, as the walkthrough's steps
 * and the explorer's results do, into its plain and code parts. A backtick
 * without its pair throws, so the tests catch a typo that would show the rest
 * of the text as code.
 */
export function partsOf(text: string): TextPart[] {
  const pieces = text.split('`');
  if (pieces.length % 2 === 0) {
    throw new Error(`A backtick has no pair in: ${text}`);
  }
  return pieces.map((piece, index) => ({code: index % 2 === 1, text: piece})).filter((part) => part.text !== '');
}

/** The code parts of a text that marks its code with backticks. */
export function codeIn(text: string): string[] {
  return partsOf(text)
    .filter((part) => part.code)
    .map((part) => part.text);
}

/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// Kept free of React and the router, so the unit tests load it with plain Node (node --test).

// Carried through the sign-in request in the OAuth2 `state` parameter. oidc-client-ts stores it
// under the request's random state value and hands it back as `user.state` on the callback, so only
// the sign-in that created it can use it: the next user of a shared device doesn't inherit it.
export interface SignInState {
  returnTo?: string;
}

// Where the sign-in callback goes: the page the sign-in started from, if it is a path in this app,
// else "/". A value such as "//host" or "/\host" would leave the app, so it's refused.
export const returnToFrom = (state: unknown): string => {
  const returnTo = (state as SignInState | undefined)?.returnTo;
  if (typeof returnTo !== 'string' || !returnTo.startsWith('/') || returnTo.startsWith('//') || returnTo.startsWith('/\\')) {
    return '/';
  }
  return returnTo;
};

// Where a sign-in the identity provider answered with an error (such as a cancelled one) started
// from, so the owner can sign in again there; "/" when the error doesn't say. react-oidc-context
// passes oidc-client-ts's ErrorResponse on as the error's innerError, and that keeps the sign-in
// request's state.
export const returnToFromSignInError = (error: unknown): string =>
  returnToFrom((error as { innerError?: { state?: unknown } } | null | undefined)?.innerError?.state);

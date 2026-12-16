/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

import { useCallback } from 'react';
import { useAuth } from 'react-oidc-context';
import { useLocation } from 'react-router-dom';
import type { SignInState } from '../utils/returnTo';

// Starts sign-in, returning afterwards to the current page with its query string (such as
// ?consentId=), or to `returnTo` when given.
export const useSignIn = () => {
  const auth = useAuth();
  const location = useLocation();

  return useCallback(
    (returnTo?: string) => {
      const state: SignInState = { returnTo: returnTo ?? location.pathname + location.search };
      return auth.signinRedirect({ state });
    },
    [auth, location.pathname, location.search],
  );
};

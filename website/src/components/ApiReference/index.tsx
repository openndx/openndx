/**
 * SPDX-License-Identifier: Apache-2.0
 * Copyright (c) 2026 Lanka Software Foundation
 */

// A service's HTTP API reference, on its API page: the openapi.yaml that the
// page's marker names, shown with Scalar. Scalar runs in the browser only, and
// only an API page loads it, since it's large.

import BrowserOnly from '@docusaurus/BrowserOnly';
import {lazy, Suspense} from 'react';
import type {ReactNode} from 'react';
import styles from './styles.module.css';

const Scalar = lazy(() => import('./Scalar'));

export default function ApiReference({data}: {data: string}): ReactNode {
  const loading = <p className={styles.loading}>Loading the API reference…</p>;
  return (
    <div className={styles.reference}>
      <BrowserOnly fallback={loading}>
        {() => (
          <Suspense fallback={loading}>
            <Scalar spec={data} />
          </Suspense>
        )}
      </BrowserOnly>
    </div>
  );
}

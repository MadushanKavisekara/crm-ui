'use client';

import dynamic from 'next/dynamic';

/** Dates and layout depend on the visitor's clock and screen, so the app renders in the browser only. */
export const CrmClient = dynamic(() => import('./crm'), { ssr: false });

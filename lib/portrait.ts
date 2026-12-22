const INK = '#141414';
export type Hair = 'short' | 'side' | 'bald' | 'curl' | 'long' | 'bob' | 'bun' | 'cap' | 'scarf';

/** c: background, s: shirt, h: hair, a: hair or hat colour, b: beard, g: glasses, m: smile, t: head tilt */
export type Face = { c: string; s: string; h: Hair; a?: string; b?: 0 | 1 | 2; g?: 0 | 1; m?: 0 | 1; t?: number };

/** Draws a small portrait as the inner markup of a 48 by 48 SVG. */
export function portrait(o: Face): string {
  const S = `stroke="${INK}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"`,
    a = o.a || INK;
  const back =
    (
      {
        long: `<path d="M10.5 40C8 22 9.5 5 24 5s16 17 13.5 35Z" fill="${a}" ${S}/>`,
        bob: `<path d="M12 31C8.5 14 14 4.5 24.5 4.5S39 14 36 31c-3 1.5-21 1.5-24 0Z" fill="${a}" ${S}/>`,
        bun: `<circle cx="25" cy="5.5" r="4.8" fill="${INK}"/>`,
        scarf: `<path d="M9 41C9 34 11.5 31 11.5 20 11.5 9 16.5 4.5 24 4.5S36.5 9 36.5 20c0 11 2.5 14 2.5 21Z" fill="${a}" ${S}/>`,
      } as Record<string, string>
    )[o.h] || '';
  const front =
    (
      {
        short: `<path d="M14.6 21C11 9 18 4.5 26 5c8.5.3 9.5 8 7.4 16-.5-3-1.3-5-2.9-6.6-4 1-9 .6-12.5-.4-1.5 1.6-2.7 4-3.4 7Z" fill="${a}" ${S}/>`,
        side: `<path d="M14.6 21C10.5 8 19 3.5 27.5 5c7.5 1.3 8 8.5 5.9 16-.5-3.2-1.4-5-2.9-6.4-4.5.2-8.5-.2-11.7-1.4-1.6 1.6-3.2 3.8-4.2 7.8Z" fill="${a}" ${S}/>`,
        bald: `<path d="M15.3 21.5c-1-2-1.1-4.5-.4-6.5M32.7 21.5c1-2 1.1-4.5.4-6.5" fill="none" ${S} stroke-width="3.6"/>`,
        curl: `<g fill="${a}"><circle cx="16" cy="13.5" r="4.2"/><circle cx="19.5" cy="8.5" r="4.6"/><circle cx="25.5" cy="7" r="5"/><circle cx="31" cy="10" r="4.5"/><circle cx="33" cy="15" r="3.6"/><circle cx="14.8" cy="18" r="2.7"/></g>`,
        long: `<path d="M15 21.5c0-5 3.5-8.5 10.5-9.3 4.5 1.5 7 4.5 7.5 9.3 2-10-1-15.5-9-15.5s-11 5.5-9 15.5Z" fill="${a}"/>`,
        bob: `<path d="M15 19.3C14 7.5 34 7.5 33 19.3c-3.5-.7-6-2.5-7.6-6-1.9 3.5-5.4 5.5-10.4 6Z" fill="${a}" ${S}/>`,
        bun: `<path d="M15 20.5C12.5 10 18 6.5 24.5 6.5S35.5 10 33 20.5c-1-5-3.5-8-8.5-8s-8.5 3-9.5 8Z" fill="${INK}"/>`,
        cap: `<path d="M14 16.5C13.5 7 18 4 24.5 4S35 7 34 16.5c-5-1.8-15-1.8-20 0Z" fill="${a}" ${S}/><path d="M13.3 17.5c6-2.7 15.5-2.7 21.5 0" fill="none" ${S} stroke-width="3"/>`,
        scarf: `<path d="M15.2 21C15 12 18.5 9.5 24 9.5S33 12 32.8 21" fill="none" ${S}/>`,
      } as Record<string, string>
    )[o.h] || '';
  return `<rect width="48" height="48" fill="${o.c}"/><g transform="rotate(${o.t || 0} 24 40)">${back}
 <path d="M3 51c.5-9 7-12 15.5-14h11C38 39 44.5 42 45 51Z" fill="${o.s}" ${S}/>
 <path d="M19.3 29v8.5c2.5 3.3 7 3.3 9.4 0V29Z" fill="#fff" ${S}/>
 <path d="M15.3 18c0-9 17.4-9 17.4 0 0 9.5-2.7 17.2-8.7 17.2S15.3 27.5 15.3 18Z" fill="#fff" ${S}/>
 ${
   o.b
     ? `<path d="M15.2 20c.3 11 3 ${o.b > 1 ? 21 : 18} 8.8 ${o.b > 1 ? 21 : 18}s8.5-${o.b > 1 ? 10 : 7} 8.8-${o.b > 1 ? 21 : 18}c-1.3 4.5-2.8 6.3-5 6.3-1.6 0-2.3-.8-3.8-.8s-2.2.8-3.8.8c-2.2 0-3.7-1.8-5-6.3Z" fill="${a}" ${S}/><path d="M21.8 30.3c1.5.8 3 .8 4.5 0" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>`
     : `<path d="M21.3 ${o.m ? 29 : 29.8}c1.8 ${o.m ? 2.2 : 0.9} 4 ${o.m ? 2.2 : 0.7} 5.7-.2" fill="none" ${S} stroke-width="1.5"/>`
 }
 ${front}
 <path d="M24.6 20.5c.4 1.8 1.2 3.2 1.5 4.3-.5.7-1.2.8-2 .7" fill="none" ${S} stroke-width="1.4"/>
 <circle cx="20.7" cy="20.5" r="1.150" fill="${INK}"/><circle cx="28.3" cy="20.5" r="1.150" fill="${INK}"/>
 ${o.g ? `<g fill="none" ${S} stroke-width="1.5"><circle cx="20.3" cy="20.5" r="3.7"/><circle cx="28.7" cy="20.5" r="3.7"/><path d="M24 20c.3-.3.7-.3 1 0"/></g>` : `<path d="M18.8 17.3c1-.8 2.3-.9 3.4-.4M26.8 16.9c1.1-.5 2.4-.4 3.4.4" fill="none" ${S} stroke-width="1.3"/>`}
 </g>`;
}

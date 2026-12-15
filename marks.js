const marks={
 breast:'<path fill="#f8c3b8" d="M19 5c-2 6-12 12-12 20a12 12 0 0 0 24 0c0-8-9-14-12-20Z"/><path fill="#fffaf2" stroke-width="1.5" d="M19 30c-2-2-7-5-7-8 0-4 5-5 7-1 2-4 7-3 7 1 0 3-5 6-7 8Z"/>',
 formula:'<g transform="rotate(24 20 20)"><path d="M11 19q5-5 2-8h13q-3 4 2 8l1 13q0 4-4 4H14q-4 0-4-4Z" fill="#fffdf8"/><path d="M11 24h17v8q0 3-4 3H14q-3 0-3-3z" fill="#ffda7d" stroke="none"/><path fill="#ffe5be" d="M13 11q0-3 4-4c-1-6 6-6 5 0q4 1 4 4"/><rect x="11" y="10.5" width="17" height="5" rx="2" fill="#ef8e61"/><path d="M12 24h15m-4-4h4m-3 9h3" stroke-width="1.5"/></g>',
 diaper:'<path fill="#c9dece" d="M4 9q16 4 32 0c1 16-4 22-13 24h-6C8 32 3 24 4 9Z"/><path d="M5 20q11 2 11 12m19-12q-11 2-11 12M4 11l8 1-1 5-7-1m32-5-8 1 1 5 7-1" fill="#fffef9"/><path d="M17 20q3 3 6 0" stroke-width="1.7"/>',
 poop:'<path d="M10 21q-2-6 5-8c5-1 5-5 3-8 7 0 10 5 9 10 5 0 7 5 4 8 7 3 5 10-1 10L10 33c-7 0-8-10 0-12Z" fill="#e6b389"/><path d="M10 21q3-1 6-1m15 3-4-1m-5-6 5-1M15 25v1m9-1v1m-6 2q2 2 4 0" stroke-width="1.65"/>',
 sleep:'<path fill="#bdc8ed" d="M24 6A15 15 0 1 0 35 24C21 30 14 14 24 6Z"/><path d="M12 23q2 3 5 1M31 6q1 6 6 6-5 1-6 6-1-5-6-6 5 0 6-6Z" fill="#ffd973" stroke-width="1.6"/>',
 growth:'<g transform="rotate(32 20 20)"><rect x="12" y="4" width="16" height="32" rx="2" fill="#fbda85"/><path d="M13 10h7m-7 5h4m-4 5h7m-7 5h4m-4 5h7" stroke-width="1.75"/></g>',
 bell:'<path d="M6 28q4-4 4-12a10 10 0 0 1 20 0q0 8 4 12ZM17 33q3 5 6 0M20 4V2"/>',
}
export const mark=name=>`<svg class="mark" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${marks[name]}</svg>`

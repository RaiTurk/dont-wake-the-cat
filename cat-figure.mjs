// 0.6.10: the cat (drawing approved by RaiTurk, 2026-12-26). Colours and positions are SVG attributes, because the
// page's security policy blocks inline styles; movement is in style.css.
import { catSize } from './cat-state.mjs';
const INK = '#111111', ACCENT = '#007d72', CAT = '#ee9540', DARK = '#c26c1b', CUSHION = '#cfe6e1';
const BODY = 'M-150 0C-170 -150 -70 -236 40 -236C156 -236 222 -140 214 -40C212 -14 200 0 176 0Z';
const HEAD = 'M-206 -92L-204 -156L-158 -128C-140 -134 -116 -134 -98 -128L-52 -156L-50 -92C-34 -34 -74 0 -128 0C-182 0 -222 -34 -206 -92Z';

const asleep = peeking => `<defs><clipPath id="cat-body"><path d="${BODY}"/></clipPath></defs>
<g class="cat-breath"><path d="${BODY}" fill="${CAT}"/><g clip-path="url(#cat-body)"><path d="M8 -240C22 -206 22 -178 8 -152L36 -160C50 -184 52 -212 42 -236ZM88 -230C104 -202 106 -174 94 -146L122 -158C134 -182 134 -204 124 -218ZM160 -192C174 -168 176 -144 166 -118L192 -132C200 -150 200 -160 236 -190Z" fill="${DARK}"/></g></g>
<g class="cat-tail"><path d="M180 0H-24A19 19 0 0 1 -24 -40H150C176 -40 190 -52 205 -76C214 -62 216 -44 212 -30C208 -10 198 0 180 0Z" fill="${DARK}"/><path d="M-24 -45H150C172 -45 186 -56 200 -78" stroke="#ffffff" stroke-width="9" fill="none"/></g>
<path d="M-50 -92L-52 -156L-98 -128M-50 -92C-38 -48 -58 -18 -92 -7" fill="none" stroke="#ffffff" stroke-width="18"/><path d="${HEAD}" fill="${CAT}"/>
<path class="cat-ear" d="M-194 -118L-193 -138L-176 -127Z" fill="${DARK}"/><path class="cat-ear" d="M-62 -118L-63 -138L-80 -127Z" fill="${DARK}"/><path d="M-134 -130h12v24h-12zM-154 -126l11 -2l2 18l-9 2zM-102 -126l-11 -2l-2 18l9 2z" fill="${DARK}"/>
<path d="M-172 -66q15 13 30 0" stroke="${INK}" stroke-width="6" stroke-linecap="round" fill="none"/>${peeking
  ? `<circle cx="-96" cy="-66" r="13" fill="#ffffff"/><circle cx="-94" cy="-64" r="6.5" fill="${INK}"/>`
  : `<path d="M-110 -66q15 13 30 0" stroke="${INK}" stroke-width="6" stroke-linecap="round" fill="none"/>`}
<path d="M-137 -46h18l-9 10z" fill="${INK}"/>`;
const awake = () => `<path d="M96 -26C176 -20 196 -92 166 -138C150 -164 166 -186 186 -190" stroke="${DARK}" stroke-width="36" stroke-linecap="round" fill="none"/>
<path d="M-88 0C-112 -96 -70 -196 0 -196C70 -196 122 -96 104 0Z" fill="${CAT}"/><path d="M104 -92l-44 10l47 14zM109 -50l-46 8l46 16z" fill="${DARK}"/><path d="M-34 0v-74M34 0v-74" stroke="#ffffff" stroke-width="7"/>
<path d="M-92 -232L-98 -318L-40 -284C-16 -291 16 -291 40 -284L98 -318L92 -232C106 -170 56 -138 0 -138C-56 -138 -106 -170 -92 -232Z" fill="${CAT}" stroke="#ffffff" stroke-width="9" stroke-linejoin="round"/>
<path d="M-82 -268L-84 -296L-62 -282ZM82 -268L84 -296L62 -282Z" fill="${DARK}"/><path d="M-6 -287h12v26h-12zM-27 -284l11 -2l2 20l-9 2zM27 -284l-11 -2l-2 20l9 2z" fill="${DARK}"/>
<circle cx="-40" cy="-216" r="25" fill="#ffffff"/><circle cx="40" cy="-216" r="25" fill="#ffffff"/><circle cx="-36" cy="-214" r="11" fill="${INK}"/><circle cx="36" cy="-214" r="11" fill="${INK}"/><path d="M-9 -184h18l-9 10z" fill="${INK}"/><ellipse cx="0" cy="-160" rx="8" ry="9" fill="${INK}"/>`;
const outline = () => { const line = 'fill="none" stroke="#767676" stroke-width="3" stroke-dasharray="7 6" stroke-linejoin="round"';
  return `<path d="M-62 -150C-36 -204 0 -236 40 -236C156 -236 222 -140 214 -40C212 -14 200 0 176 0L-128 -2" ${line}/><path d="M-206 -92L-204 -156L-158 -128C-140 -134 -116 -134 -98 -128L-52 -156L-50 -92C-34 -34 -74 -2 -128 -2C-182 -2 -222 -34 -206 -92Z" ${line}/>`; };
// The app's own figure, one finger to the lips; hands up when the cat is awake.
const person = (you, up) => `<g transform="translate(58 400)"><g fill="none" stroke="${ACCENT}" stroke-width="8" stroke-linejoin="round"><path d="${up ? 'M-9 -135L-34 -152L-30 -184M9 -135L34 -152L30 -184' : 'M-9 -135L-25 -109L-22 -78M9 -135L30 -128L8 -166'}"/><path d="M-5 -85L-9 0M5 -85L9 0"/></g><path d="M-13 -139H13L8 -83H-8Z" fill="${ACCENT}"/><circle cx="0" cy="-172" r="12.5" fill="${ACCENT}"/><text class="cat-you" x="0" y="32" text-anchor="middle" font-weight="700" fill="${ACCENT}">${you}</text></g>`;

/** kind: 'asleep' | 'peeking' | 'awake' | 'unknown'. reaction: '' | 'purr' | 'ear' | 'stretch' | 'tail'. you and alt are already escaped. */
export function catDrawing({ kind, sleepMs = 0, you, alt, reaction = '' }) {
  const size = kind === 'unknown' ? 0.7 : kind === 'awake' ? Math.min(catSize(sleepMs), 1.12) : catSize(sleepMs);
  const body = kind === 'unknown' ? outline() : kind === 'awake' ? awake() : asleep(kind === 'peeking');
  return `<svg class="cat${reaction ? ' does-' + reaction : ''}" viewBox="0 0 760 440" role="img" aria-label="${alt}"><rect x="124" y="376" width="632" height="24" rx="12" fill="${CUSHION}"/><line x1="0" y1="401" x2="760" y2="401" stroke="${INK}" stroke-width="2"/>${person(you, kind === 'awake')}<g transform="translate(440 376) scale(${size.toFixed(3)})"><g class="cat-all">${body}</g></g>${reaction === 'purr' ? `<text x="${Math.max(112, Math.round(440 - 270 * size))}" y="${Math.round(376 - 205 * size)}" font-size="44" font-weight="600" letter-spacing="-1" fill="${INK}">purrrr</text>` : ''}</svg>`;
}
/** 24 small bars, one per hour held. */
export const hourTicks = done => `<svg class="cat-ticks" viewBox="0 0 475 20" role="img" aria-label="${done} / 24">${Array.from({ length: 24 }, (_, i) => `<rect x="${i * 20}" width="15" height="20" fill="${i < done ? ACCENT : '#c4c4c4'}"/>`).join('')}</svg>`;

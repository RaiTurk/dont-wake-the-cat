// What the page says, worked out from the feed and the clock. No network and no DOM here, so it can be tested.
// The cat's own rules and drawing are copies of the app's files (cat-state.mjs, cat-figure.mjs): do not edit them here.
import { catState, spanParts, spanText, unitWord, AWAKE_MS } from './cat-state.mjs';
import { catDrawing } from './cat-figure.mjs';
const MIN = 60_000, HOUR = 60 * MIN;
/** News older than this is shown with a warning; much older news is not shown as the present any more. */
export const STALE_MS = 30 * MIN, LOST_MS = 6 * HOUR;

/** cat.json: {v:1, checkedAt: ms, wakes:[{id, at: ms}]}. No names and no device keys. Anything else is refused. */
export function readFeed(x) {
  if (x?.v !== 1 || !Number.isSafeInteger(x.checkedAt) || !Array.isArray(x.wakes) || x.wakes.length > 2000) return null;
  if (!x.wakes.every(w => typeof w?.id === 'string' && w.id.length <= 64 && Number.isSafeInteger(w.at))) return null;
  return { checkedAt: x.checkedAt, pokes: x.wakes.map(w => ({ hash: w.id, author: w.id, at_us: w.at * 1000 })) };
}
/** 'looking' before the first answer, 'lost' without usable news, else 'awake' | 'small' | 'asleep'. */
export function screenOf(feed, state, now, tried) {
  if (!feed) return tried ? 'lost' : 'looking';
  if (now - feed.checkedAt > LOST_MS) return 'lost';
  if (state.awake) return 'awake';
  return state.last && state.sleepMs < AWAKE_MS ? 'small' : 'asleep';
}
const when = (ms, zone) => new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: zone });
const day = (ms, zone) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: zone });
const big = ms => { const [a, b] = spanParts(ms); return `<p class="big"><span>${a[0]}</span> <span class="rest">${unitWord(a, 'en')}${b ? `<br>${b[0]} ${unitWord(b, 'en')}` : ''}</span></p>`; };

export function view(feed, now, { tried = true, zone } = {}) {
  const s = catState(feed?.pokes, now), screen = screenOf(feed, s, now, tried), last = s.last, known = screen !== 'lost' && screen !== 'looking';
  let title = 'Whatever you do, don’t wake the cat.', tab = 'Don’t wake the cat', label = '', time = '', fresh = '';
  let lead = 'It is the same cat on every computer that has the app. The longer it sleeps, the bigger it gets. If one person wakes it, it wakes up for everybody.';
  if (screen === 'asleep') { label = 'Asleep for'; time = big(s.sleepMs); tab = `Asleep for ${spanText(s.sleepMs)}`; }
  if (screen === 'small') {
    title = 'Somebody woke the cat.'; time = '<p class="word">Just fell asleep</p>'; tab = 'Just fell asleep';
    lead = `That was ${spanText(now - last.at)} ago. It had slept for ${spanText(last.sleptMs)}. Now it is small again.`;
  }
  if (screen === 'awake') {
    title = 'Somebody woke the cat.'; label = 'It had slept for'; time = big(last.sleptMs); tab = 'The cat is awake';
    lead = 'It is awake on every computer that has the app. In a few minutes it falls asleep again, small.';
  }
  if (screen === 'looking') title = 'Looking for the cat…';
  if (screen === 'lost') {
    title = 'We’ve lost sight of the cat.';
    lead = `${feed ? `Our last news is from ${when(feed.checkedAt, zone)}. ` : ''}The computer that tells this page about the cat is not answering. The cat does not live here, so you can still find it in the app.`;
  }
  if (known) {
    const age = Math.max(0, now - feed.checkedAt), ago = age < MIN ? 'less than a minute ago' : `${spanText(age)} ago`;
    fresh = age > STALE_MS ? `Last checked ${ago}. Somebody may have woken it since.` : `Last checked ${ago}.`;
  }
  const alt = !known ? 'The outline of a cat, next to a person' : s.awake ? 'An orange cat, awake, next to a person for size' : 'An orange cat asleep on a cushion, next to a person for size';
  const scene = catDrawing({ kind: !known ? 'unknown' : s.awake ? 'awake' : 'asleep', sleepMs: s.awake ? last.sleptMs : s.sleepMs, you: 'You', alt });
  // Behind the button: the cat opens one eye, as in the app when somebody holds the button there.
  const peek = !known || s.awake ? scene : catDrawing({ kind: 'peeking', sleepMs: s.sleepMs, you: 'You', alt: 'An orange cat that has opened one eye, next to a person for size' });
  const wakes = s.wakes.slice(0, 10), max = Math.max(1, ...wakes.map(w => w.sleptMs));
  const past = !known ? '' : !wakes.length ? '<p class="home">Nobody has woken it yet.</p>'
    : `<ol class="past">${wakes.map(w => `<li><span class="muted">${day(w.at, zone)}</span><svg viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden="true"><rect width="${Math.max(1.5, Math.round(w.sleptMs / max * 1000) / 10)}" height="14" fill="#ee9540"/></svg><span>${spanText(w.sleptMs)}</span></li>`).join('')}</ol><p class="muted">The app shows who woke it.</p>`;
  return { screen, title, tab, lead, time: (label ? `<h2>${label}</h2>` : '') + time, fresh, scene, peek, button: screen === 'awake' ? 'Get the app' : 'Wake the cat', past, longest: known && wakes.length ? `Longest sleep: ${spanText(s.longestMs)}` : '' };
}

export function shareText(feed, now) {
  const s = catState(feed?.pokes, now), screen = screenOf(feed, s, now, true), last = s.last;
  const rule = 'If one person wakes it, it wakes up on every computer that has the app.';
  const text = { asleep: `PLEASE DON’T WAKE UP THIS CAT.\n\nIt’s been asleep for ${spanText(s.sleepMs)}. ${rule}`,
    small: last && `SOMEBODY WOKE UP THE CAT.\n\nIt had slept for ${spanText(last.sleptMs)}. It’s asleep again now, and very small. Please don’t do it again.`,
    awake: last && `SOMEBODY WOKE UP THE CAT.\n\nIt had slept for ${spanText(last.sleptMs)}. Right now it’s awake on every computer that has the app.` }[screen]
    ?? `PLEASE DON’T WAKE UP THIS CAT.\n\n${rule}`;
  return `A crucial message to everyone on the internet:\n\n${text}\n\nNo central server runs it, it’s built on @holochain.`;
}
/** 'phone' | 'windows' | 'mac' | 'linux' | 'other'. An iPad says it is a Mac, but has a touch screen. */
export function platformOf(ua, touchPoints = 0) {
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua) || /Macintosh/.test(ua) && touchPoints > 1) return 'phone';
  return /Windows/.test(ua) ? 'windows' : /Macintosh/.test(ua) ? 'mac' : /CrOS/.test(ua) ? 'other' : /Linux/.test(ua) ? 'linux' : 'other';
}

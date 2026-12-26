// 0.6.10 "The cat": everything the page shows is worked out here from the list of pokes and the clock, with no
// network and no DOM, so every device with the same list shows the same cat.
const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
/** The cat's first moment. Fixed: before anybody wakes it, it has slept since then on every computer. */
export const BORN_MS = Date.UTC(2026, 11, 26);
/** Awake for ten minutes, then it falls asleep again by itself. */
export const AWAKE_MS = 10 * MIN;
/** The network checks the 30 days. The 24 hours of holding only the app can check. */
export const GAP_MS = 30 * DAY;
export const HOLD_S = 24 * 3600;
/** Two ticks further apart than this mean the computer slept or the page stood still: that time does not count. */
const MAX_TICK_MS = 150_000;

/** pokes: [{hash, author, at_us}], in any order, repeats allowed. */
export function catState(pokes, nowMs, bornMs = BORN_MS) {
  const known = new Map();
  for (const p of pokes ?? []) {
    const at = Math.floor(p.at_us / 1000);
    // A poke more than ten minutes ahead of this clock waits until its time comes.
    if (Number.isSafeInteger(at) && at >= bornMs && at <= nowMs + AWAKE_MS) known.set(p.hash, { hash: p.hash, author: p.author, at });
  }
  const wakes = [];
  let asleepSince = bornMs, longestMs = 0;
  for (const p of [...known.values()].sort((a, b) => a.at - b.at || (a.hash < b.hash ? -1 : 1))) {
    const last = wakes.at(-1);
    if (last && p.at < last.at + AWAKE_MS) { if (!last.by.includes(p.author)) last.by.push(p.author); continue; }
    const sleptMs = Math.max(0, p.at - asleepSince);
    wakes.push({ at: p.at, by: [p.author], sleptMs });
    longestMs = Math.max(longestMs, sleptMs);
    asleepSince = p.at + AWAKE_MS;
  }
  const last = wakes.at(-1) ?? null, awake = !!last && nowMs < asleepSince, sleepMs = awake ? 0 : Math.max(0, nowMs - asleepSince);
  return { awake, last, asleepSince, sleepMs, longestMs: Math.max(longestMs, sleepMs), wakes: wakes.reverse() };
}
/** How big it is drawn: grows fast on the first days, then ever more slowly. */
export const catSize = sleepMs => 0.3 + 1.15 * (1 - Math.exp(-(sleepMs / HOUR) / 70));

/** The hours this device held, as stored: {poke: hash of its own latest poke or '', s: seconds}. */
export function readCredit(text) {
  try {
    const v = JSON.parse(text ?? '');
    if (typeof v.poke === 'string' && v.poke.length <= 64 && Number.isFinite(v.s) && v.s >= 0) return { poke: v.poke, s: Math.min(v.s, HOLD_S) };
  } catch { /* nothing stored yet */ }
  return { poke: '', s: 0 };
}
/** A new poke by this device starts the 24 hours again. */
export const creditFor = (credit, ownPoke) => ownPoke && ownPoke !== credit.poke ? { poke: ownPoke, s: 0 } : credit;
/** Adds the time since the previous tick when the device was holding at both. tick: {wall, mono, holding}. */
export function addHeld(credit, before, tick) {
  if (!before?.holding || !tick.holding || credit.s >= HOLD_S) return credit;
  const wall = tick.wall - before.wall, mono = tick.mono - before.mono;
  if (wall <= 0 || mono <= 0 || wall > MAX_TICK_MS || mono > MAX_TICK_MS) return credit;
  return { ...credit, s: Math.min(HOLD_S, credit.s + Math.min(wall, mono) / 1000) };
}
/** May this device wake the cat? kind: 'yes' | 'new' (24 hours not done, never woke it) | 'used'. */
export function wakeRight(credit, ownLastMs, nowMs) {
  const hours = Math.floor(credit.s / 3600), nextMs = ownLastMs == null ? null : ownLastMs + GAP_MS;
  if (credit.s >= HOLD_S && (nextMs == null || nowMs >= nextMs)) return { kind: 'yes', hours, nextMs };
  return { kind: nextMs == null || nowMs >= nextMs ? 'new' : 'used', hours, nextMs };
}

/** Have the others answered? Two different devices are enough; after 20 seconds one is. */
export function syncState({ startedMs, answered, nowMs }) {
  if (answered >= 2 || (answered >= 1 && nowMs - startedMs >= 20_000)) return 'ready';
  return nowMs - startedMs >= 60_000 ? 'noreach' : 'looking';
}
/** seenWakeMs: the last wake-up this device already showed; null on the very first start. */
export function newsOf(state, seenWakeMs, sessionMs, nowMs) {
  if (seenWakeMs == null || state.awake || !state.last || state.last.at <= seenWakeMs) return null;
  if (nowMs - Math.max(sessionMs, state.asleepSince) > 12 * HOUR) return null;
  return state.last.at < sessionMs ? 'away' : 'late';
}
/** One word for what the page shows. */
export function catScreen(sync, state) {
  if (sync !== 'ready') return sync;
  if (state.awake) return 'awake';
  return state.last && state.sleepMs < AWAKE_MS ? 'small' : 'asleep';
}

const unit = (n, one, many, tr, l) => l === 'tr' ? `${n} ${tr}` : `${n} ${n === 1 ? one : many}`;
const DAYS = ['day', 'days', 'gün'], HOURS = ['hour', 'hours', 'saat'], MINUTES = ['minute', 'minutes', 'dakika'];
/** The two parts that matter: days and hours, hours and minutes, or minutes. */
export function spanParts(ms) {
  const m = Math.max(0, Math.floor(ms / MIN)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24;
  if (d) return [[d, DAYS], [h, HOURS]];
  if (h) return [[h, HOURS], [m % 60, MINUTES]];
  return [[m, MINUTES], null];
}
export const unitWord = ([n, [one, many, tr]], l) => l === 'tr' ? tr : n === 1 ? one : many;
export function spanText(ms, l = 'en') {
  if (ms < MIN) return l === 'tr' ? '1 dakikadan az' : 'less than a minute';
  return spanParts(ms).filter((p, i) => p && (i === 0 || p[0] > 0)).map(([n, w]) => unit(n, ...w, l)).join(' ');
}
export const joinNames = (names, l = 'en') => {
  const and = l === 'tr' ? ' ve ' : ' and ';
  return names.length < 2 ? names[0] ?? '' : names.slice(0, -1).join(', ') + and + names.at(-1);
};

const END = '\n\nRai Community, built on @holochain\nhttps://github.com/RaiTurk/rai-community-app';
/** What "Share on X" writes. Always English, never a nickname. */
export function catShareText(screen, state, mine) {
  const slept = spanText(screen === 'awake' ? state.last.sleptMs : state?.sleepMs ?? 0);
  return ({
    asleep: `There’s a cat asleep on my computer. The same cat is asleep on everyone else’s. It’s been ${slept}.\n\nOne button wakes it up for all of us.\n\nWhatever you do, don’t download this and press it.`,
    small: 'There’s a cat asleep on my computer. The same cat is asleep on everyone else’s. Somebody woke it up a few minutes ago.\n\nWhatever you do, don’t download this and do it again.',
    awake: mine ? `I woke the cat. It had slept for ${slept}, on my computer and everyone else’s.\n\nI know. I’m sorry.\n\nWhatever you do, don’t download this and do the same.`
      : `Somebody just woke the cat. It had slept for ${slept}, on my computer and everyone else’s.\n\nIt’s about to fall asleep again. Whatever you do, don’t download this and wake it.`,
  }[screen] ?? 'There’s one cat living on my computer and everyone else’s. One button wakes it up for all of us.\n\nWhatever you do, don’t download this and press it.') + END;
}
export const catShareUrl = text => 'https://x.com/intent/post?' + new URLSearchParams({ text });

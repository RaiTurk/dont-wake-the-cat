import { readFeed, view, shareText, platformOf } from './view.mjs';
const $ = id => document.getElementById(id);
let clockOffset = 0;
async function loadFeed() {
  const [answer] = await Promise.all([fetch(document.querySelector('meta[name=cat-feed]').content, { cache: 'no-cache' }), setClock()]);
  if (!answer.ok) throw Error(`cat.json: ${answer.status}`);
  return answer.json();
}
/** A visitor's clock can be hours off. This page's own server settles it (the news may come from another server, whose
 *  clock a page is not allowed to read). Small differences may be caching and are left alone. */
async function setClock() {
  try {
    const off = Date.parse((await fetch('icon.png', { method: 'HEAD', cache: 'no-store' })).headers.get('date') ?? '') - Date.now();
    clockOffset = Math.abs(off) > 15 * 60_000 ? off : 0;
  } catch { /* the visitor's own clock, then */ }
}
/** The draft passes its own load, now and platform; the real page passes nothing. */
export function start({ load = loadFeed, now = () => Date.now() + clockOffset, platform = platformOf(navigator.userAgent, navigator.maxTouchPoints) } = {}) {
  let feed = null, tried = false, shown = '', scene = '', title = '';
  const address = () => document.querySelector('link[rel=canonical]')?.href ?? location.origin + location.pathname;
  const xLink = () => 'https://x.com/intent/post?' + new URLSearchParams({ text: shareText(feed, now()), url: address() });

  function draw() {
    const v = view(feed, now(), { tried }), next = JSON.stringify(v);
    $('share').href = xLink();
    if (next === shown) return;
    shown = next;
    $('title').textContent = v.title; $('lead').textContent = v.lead; $('fresh').textContent = v.fresh; $('longest').textContent = v.longest;
    $('time').innerHTML = v.time; $('past').innerHTML = v.past; $('past-row').hidden = !v.past;
    document.title = v.tab;
    if (v.scene !== scene) { scene = v.scene; $('scene').innerHTML = scene; for (const a of $('scene').getAnimations?.({ subtree: true }) ?? []) a.startTime = 0; }
    if (title && title !== v.title) $('live').textContent = v.title;
    title = v.title;
  }
  async function check() {
    try { feed = readFeed(await load()) ?? feed; } catch (error) { console.debug('No news of the cat', error); }
    tried = true; draw();
  }

  const button = (text, primary, href) => { const b = document.createElement(href ? 'a' : 'button'); if (href) b.href = href; else b.type = 'button'; b.className = 'button' + (primary ? ' primary' : ''); b.textContent = text; return b; };
  let first;
  if (platform === 'phone') {
    first = button('Send it to your computer', true);
    first.onclick = async () => {
      if (navigator.share) { try { await navigator.share({ title: 'Don’t wake the cat', url: address() }); return; } catch (error) { if (error?.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(address()); $('live').textContent = first.textContent = 'Link copied'; setTimeout(() => first.textContent = 'Send it to your computer', 2500); }
      catch { $('note').textContent = 'Open this address on your computer: ' + address(); }
    };
    $('note').textContent = 'On a phone you can only watch. The app that can wake it runs on Windows, Mac and Linux.';
  } else {
    const windows = platform === 'windows' && document.querySelector('.files a[href$=".exe"]')?.href;
    first = button({ windows: 'Get the app for Windows', mac: 'Get the app for Mac', linux: 'Get the app for Linux' }[platform] ?? 'Get the app', true, windows || '#get');
  }
  const share = button('Share on X', false, xLink()); share.id = 'share'; share.target = '_blank'; share.rel = 'noopener noreferrer';
  $('buttons').replaceChildren(first, share);

  draw(); void check();
  setInterval(draw, 5_000);
  setInterval(() => { if (!document.hidden) void check(); }, 60_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void check(); });
}

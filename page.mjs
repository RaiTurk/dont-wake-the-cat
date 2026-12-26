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
  let feed = null, tried = false, shown = '', scene = '', peek = '', title = '';
  const address = () => document.querySelector('link[rel=canonical]')?.href ?? location.origin + location.pathname;
  const xLink = () => 'https://x.com/intent/post?' + new URLSearchParams({ text: shareText(feed, now()), url: address() });

  function draw() {
    const v = view(feed, now(), { tried }), next = JSON.stringify(v);
    $('share').href = xLink();
    if (next === shown) return;
    shown = next;
    $('title').textContent = v.title; $('lead').textContent = v.lead; $('fresh').textContent = v.fresh; $('longest').textContent = v.longest;
    $('time').innerHTML = v.time; $('past').innerHTML = v.past; $('past-row').hidden = !v.past;
    document.title = v.tab; $('wake-open').textContent = v.button;
    if (v.peek !== peek) { peek = v.peek; if (box.open) $('wake-scene').innerHTML = peek; }
    if (v.scene !== scene) { scene = v.scene; $('scene').innerHTML = scene; for (const a of $('scene').getAnimations?.({ subtree: true }) ?? []) a.startTime = 0; }
    if (title && title !== v.title) $('live').textContent = v.title;
    title = v.title;
  }
  async function check() {
    try { feed = readFeed(await load()) ?? feed; } catch (error) { console.debug('No news of the cat', error); }
    tried = true; draw();
  }

  const button = (text, primary, href) => { const b = document.createElement(href ? 'a' : 'button'); if (href) b.href = href; else b.type = 'button'; b.className = 'button' + (primary ? ' primary' : ''); b.textContent = text; return b; };
  function sendButton() {
    const b = button('Send it to your computer', true);
    b.onclick = async () => {
      if (navigator.share) { try { await navigator.share({ title: 'Don’t wake the cat', url: address() }); return; } catch (error) { if (error?.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(address()); $('live').textContent = b.textContent = 'Link copied'; setTimeout(() => b.textContent = 'Send it to your computer', 2500); }
      catch { $('wake-note').textContent = 'Open this address on your computer: ' + address(); }
    };
    return b;
  }
  /** The wake button wakes nothing here, and says so: it opens the way to the app. */
  const box = $('wake');
  function openWake() {
    const phone = platform === 'phone', awake = $('wake-open').textContent !== 'Wake the cat', files = [...document.querySelectorAll('.files li')], mine = files.filter(li => li.dataset.for === platform);
    $('wake-scene').innerHTML = peek;
    $('wake-title').textContent = awake ? 'It is already awake' : 'You can only wake it from the app';
    $('wake-text').textContent = (awake ? 'Somebody got there before you, and everyone with the app can see who it was.' : 'The cat lives on the computers of people who have the app, not on this website. If you wake it, everyone with the app will see your nickname.')
      + (phone ? ' The app runs on Windows, Mac and Linux, not on phones.' : '');
    $('wake-note').replaceChildren();
    const actions = [];
    if (phone) actions.push(sendButton());
    else for (const li of mine.length ? mine : files) {
      const links = li.querySelectorAll('p:first-child a'), name = li.querySelector('h3').textContent;
      links.forEach((a, i) => actions.push(button(links.length > 1 ? `${name}: ${a.textContent}` : `Download for ${name}`, mine.length > 0 && i === 0, a.href)));
    }
    if (mine.length) {
      const help = mine[0].querySelector('p + p').cloneNode(true), other = document.createElement('p'), link = document.createElement('a');
      link.href = '#get'; link.textContent = 'Other computers'; link.onclick = () => box.close(); other.append(link); $('wake-note').append(help, other);
    }
    const leave = button('Let it sleep', false); if (awake) leave.textContent = 'Close'; leave.onclick = () => box.close();
    $('wake-buttons').replaceChildren(...actions, leave);
    box.showModal();
  }
  box.onclick = event => { if (event.target === box) box.close(); }; // a click next to the box
  box.onclose = () => $('wake-scene').replaceChildren();
  const wake = button('Wake the cat', true); wake.id = 'wake-open'; wake.setAttribute('aria-haspopup', 'dialog'); wake.onclick = openWake;
  if (platform === 'phone') $('note').textContent = 'On a phone you can only watch. The app that can wake it runs on Windows, Mac and Linux.';
  const share = button('Share on X', false, xLink()); share.id = 'share'; share.target = '_blank'; share.rel = 'noopener noreferrer';
  $('buttons').replaceChildren(wake, share);

  draw(); void check();
  setInterval(draw, 5_000);
  setInterval(() => { if (!document.hidden) void check(); }, 60_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void check(); });
}

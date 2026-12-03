/* Culture Kidz Youth Ministry: the public app (index.html).
   Reads everything from data/content.json, which the dashboard updates. */
'use strict';
{
const { $, e, safe, img, today, pd, fd, byDate, ytId, normalize } = CK;
let D = normalize(null);

/* ---------- small builders ---------- */
const ph = (src, t) => img(src) ? `<img src="${e(img(src))}" alt="" loading="lazy">` : e((t || 'CK').trim().slice(0, 2).toUpperCase());
const postCard = p => `<article class="card">${img(p.img) ? `<div class="ph">${ph(p.img)}</div>` : ''}<div class="bd"><span class="tag ${p.kind === 'Daily' ? 'b' : ''}">${e(p.kind || 'Post')}</span><h3>${e(p.title)}</h3><div class="meta">${e(fd(p.date))}</div><p class="body">${e(p.body)}</p></div></article>`;
const spotCard = s => `<article class="card"><div class="ph">${ph(s.img, s.name)}</div><div class="bd"><span class="tag">Spotlight</span><h3>${e(s.name)}</h3>${s.title ? `<div class="meta">${e(s.title)}</div>` : ''}<p class="body">${e(s.body)}</p></div></article>`;
const evRow = v => { const d = pd(v.date); return `<div class="ev"><div class="d"><span>${d ? e(d.toLocaleDateString(undefined, { month: 'short' })) : ''}</span><b>${d ? d.getDate() : '?'}</b><span>${d ? e(d.toLocaleDateString(undefined, { weekday: 'short' })) : ''}</span></div><div><h3>${e(v.title)}</h3><div class="meta"><span class="t">${e(v.time)}</span>${v.place ? ' · ' + e(v.place) : ''}</div><p class="body">${e(v.details)}</p></div></div>`; };
const empty = t => `<div class="empty">${e(t)}</div>`;
const vidCard = v => {
  const id = ytId(v.url), u = safe(v.url);
  const media = id
    ? `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${e(id)}" title="${e(v.title || 'Video')}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>`
    : `<div class="ph" style="background:#05070d"><svg viewBox="0 0 80 56" width="80" aria-hidden="true"><rect width="80" height="56" rx="14" fill="#ffd400"/><path d="M32 16 L56 28 L32 40Z" fill="#111"/></svg></div>`;
  return `<article class="card">${media}<div class="bd"><h3>${e(v.title)}</h3><div class="meta">${e(fd(v.date))}${u ? ` · <a href="${e(u)}" target="_blank" rel="noopener">Open on YouTube</a>` : ''}</div></div></article>`;
};

/* ---------- render ---------- */
function render() {
  const s = D.site, name = s.name || 'Culture Kidz Youth Ministry';
  $('#hName').textContent = name; $('#fName').textContent = name;
  $('#heroText').textContent = s.welcome || '';
  const logo = img(s.logo);
  $('#mk').innerHTML = `<img src="${e(logo || 'images/mark.webp')}" alt="">`;
  $('#homeLogo').src = logo || 'images/logo.webp';
  $('#aboutLogo').src = logo || 'images/logo.webp';
  renderSlides();

  const posts = byDate(D.posts, -1), wk = posts.find(p => p.kind === 'Weekly'), dl = posts.filter(p => p.kind !== 'Weekly').slice(0, 6);
  $('#weekly').innerHTML = wk ? `<article class="feat"><div class="bd"><span class="tag b">This week</span><h2>${e(wk.title)}</h2><div class="meta">${e(fd(wk.date, { weekday: 'long', month: 'long', day: 'numeric' }))}</div><p class="body" style="font-size:17px">${e(wk.body)}</p></div><div class="ph">${img(wk.img) ? ph(wk.img) : '<img src="images/logo.webp" alt="" style="object-fit:contain;padding:24px">'}</div></article>` : empty('No weekly post yet.');
  $('#daily').innerHTML = dl.length ? dl.map(postCard).join('') : empty('No daily posts yet.');
  $('#spotGrid').innerHTML = D.spotlight.length ? D.spotlight.map(spotCard).join('') : empty('Our first youth spotlight is coming soon.');

  const up = byDate(D.events).filter(v => (v.date || '') >= today());
  $('#evList').innerHTML = up.length ? up.map(evRow).join('') : empty('No upcoming events right now. Check back soon!');

  $('#aboutText').textContent = s.about || ''; $('#mission').textContent = s.mission || '';
  $('#schedule').textContent = s.schedule || ''; $('#schedule2').textContent = s.schedule || ''; $('#address').textContent = s.address || '';

  const yt = safe(s.youtube);
  $('#ytBtn').innerHTML = yt ? `<a class="btn sm" href="${e(yt)}" target="_blank" rel="noopener">Visit our channel</a>` : '';
  $('#videos').innerHTML = D.videos.length ? byDate(D.videos, -1).map(vidCard).join('') : empty('Videos will show here soon.');

  const gal = byDate(D.gallery, -1).filter(g => img(g.img));
  $('#gal').innerHTML = gal.length ? gal.map((g, i) => `<button data-g="${i}" aria-label="${e(g.caption || 'Photo')}"><img src="${e(img(g.img))}" alt="" loading="lazy">${g.caption ? `<span>${e(g.caption)}</span>` : ''}</button>`).join('') : `<div style="grid-column:1/-1">${empty('Photos are on the way.')}</div>`;

  const net = [['facebook', 'Facebook', 'f', '#1d4fd8', 'Like our page'], ['instagram', 'Instagram', 'ig', '#c2186b', 'Follow our stories'], ['tiktok', 'TikTok', 'tt', '#111', 'Watch our clips'], ['youtube', 'YouTube', 'yt', '#c4161c', 'Subscribe']];
  $('#soc').innerHTML = net.map(([k, l, a, c, sub]) => {
    const u = safe(s[k]);
    return u ? `<a href="${e(u)}" target="_blank" rel="noopener" style="background:${c}"><i>${a}</i><span style="all:unset">${l}<small>${sub}</small></span></a>`
             : `<span style="background:${c}"><i>${a}</i>${l}<small style="margin-left:auto">Link coming soon</small></span>`;
  }).join('');
  const ct = [];
  if (s.email) ct.push(`<p><b>Email</b><br><a href="mailto:${e(s.email)}">${e(s.email)}</a></p>`);
  if (s.phone) ct.push(`<p><b>Phone</b><br><a href="tel:${e(String(s.phone).replace(/[^\d+]/g, ''))}">${e(s.phone)}</a></p>`);
  if (s.address) ct.push(`<p><b>Find us</b><br><span class="body">${e(s.address)}</span></p>`);
  $('#contact').innerHTML = ct.join('') || '<p>Contact details coming soon.</p>';
}

/* ---------- slideshow ---------- */
let slideKey = '', sIdx = 0, sTimer = null;
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const slideList = () => {
  const g = byDate(D.gallery, -1).filter(x => img(x.img)).slice(0, 12).map(x => ({ src: img(x.img), cap: x.caption || '' }));
  return g.length ? g : [{ src: 'images/flyer.webp', cap: '' }];
};
function renderSlides() {
  const L = slideList(), key = JSON.stringify(L);
  if (key === slideKey) return; slideKey = key; sIdx = 0;
  $('#slides').innerHTML = L.map((s, i) => `<figure class="slide" aria-label="${i + 1} of ${L.length}"><img src="${e(s.src)}" alt="${e(s.cap)}" ${i ? 'loading="lazy"' : ''}>${s.cap ? `<figcaption>${e(s.cap)}</figcaption>` : ''}</figure>`).join('');
  $('#dots').innerHTML = L.length > 1 ? L.map((_, i) => `<button aria-label="Show photo ${i + 1}" data-s="${i}"></button>`).join('') : '';
  const many = L.length > 1; $('#sPrev').hidden = !many; $('#sNext').hidden = !many; markDot();
}
const go = i => { const s = $('#slides'), n = s.children.length; if (!n) return; sIdx = (i + n) % n; s.scrollTo({ left: s.children[sIdx].offsetLeft, behavior: reduce() ? 'auto' : 'smooth' }); markDot(); };
const markDot = () => document.querySelectorAll('#dots button').forEach((d, i) => d.setAttribute('aria-current', i === sIdx));
function restart() { clearInterval(sTimer); if (reduce()) return; sTimer = setInterval(() => { if (!document.hidden && $('#t-home').classList.contains('on')) go(sIdx + 1); }, 5000); }
$('#sPrev').addEventListener('click', () => { go(sIdx - 1); restart(); });
$('#sNext').addEventListener('click', () => { go(sIdx + 1); restart(); });
$('#dots').addEventListener('click', ev => { const d = ev.target.closest('[data-s]'); if (d) { go(+d.dataset.s); restart(); } });
$('#slides').addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft') { go(sIdx - 1); restart(); } if (ev.key === 'ArrowRight') { go(sIdx + 1); restart(); } });
$('#slides').addEventListener('scroll', () => { const s = $('#slides'); const i = Math.round(s.scrollLeft / Math.max(1, s.clientWidth)); if (i !== sIdx) { sIdx = i; markDot(); } }, { passive: true });

/* ---------- tabs (#home, #about, ...) ---------- */
const TABS = ['home', 'about', 'check-us-out', 'gallery', 'events', 'connect'];
function route() {
  let h = location.hash.slice(1); if (!TABS.includes(h)) h = 'home';
  document.querySelectorAll('section.tab').forEach(s => s.classList.toggle('on', s.id === 't-' + h));
  document.querySelectorAll('#nav a').forEach(a => {
    const on = a.getAttribute('href') === '#' + h;
    if (on) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else a.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);

/* ---------- photo viewer ---------- */
$('#gal').addEventListener('click', ev => {
  const b = ev.target.closest('[data-g]'); if (!b) return;
  const g = byDate(D.gallery, -1).filter(x => img(x.img))[+b.dataset.g];
  $('#lbImg').src = img(g.img); $('#lbCap').textContent = g.caption || ''; $('#lb').classList.add('on'); $('#lbX').focus();
});
const closeLb = () => $('#lb').classList.remove('on');
$('#lbX').addEventListener('click', closeLb);
$('#lb').addEventListener('click', ev => { if (ev.target.id === 'lb') closeLb(); });
addEventListener('keydown', ev => { if (ev.key === 'Escape') closeLb(); });

/* ---------- install on phone / computer ---------- */
let deferred = null;
const dismissed = () => { try { return localStorage.getItem('ck-install-x') === '1'; } catch (_) { return false; } };
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
addEventListener('beforeinstallprompt', ev => {
  ev.preventDefault(); deferred = ev;
  if (dismissed() || standalone) return;
  $('#installTxt').textContent = 'Install Culture Kidz on this device for one-tap access.';
  $('#installBtn').hidden = false; $('#install').classList.add('on');
});
$('#installBtn').addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; $('#install').classList.remove('on'); });
$('#installX').addEventListener('click', () => { $('#install').classList.remove('on'); try { localStorage.setItem('ck-install-x', '1'); } catch (_) {} });
if (!standalone && !dismissed()) {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) { $('#installTxt').textContent = 'On iPhone or iPad: tap the Share button, then "Add to Home Screen".'; $('#install').classList.add('on'); }
  else if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Edg/.test(ua)) { $('#installTxt').textContent = 'On a Mac: in Safari choose File, then "Add to Dock".'; $('#install').classList.add('on'); }
}
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

/* ---------- load content ---------- */
route(); render(); restart();
fetch('data/content.json?v=' + Date.now(), { cache: 'no-store' })
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(d => { D = normalize(d); render(); })
  .catch(() => CK.toast('Could not load the latest posts. Check your connection.'));
}

/* Culture Kidz Youth Ministry: the dashboard (admin.html).
   Edits data/content.json and uploads photos to images/uploads/ in your
   GitHub repository using the GitHub API. GitHub Pages then republishes
   the app, usually within a minute or two. */
'use strict';
{
const { $, e, img, today, byDate, uid, toast, SCHEMA, normalize } = CK;
const CONTENT = 'data/content.json';
const KEY = 'ck-github';

let D = normalize(null), sha = null, cfg = null, dirty = false, busy = false;
let cur = 'posts', editId = null;

/* ---------- GitHub connection (saved on this device only) ---------- */
const loadCfg = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } };
const saveCfg = c => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (_) { toast('This browser would not save the connection.'); } };

const b64enc = s => { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(r); };
const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/\s/g, '')), c => c.charCodeAt(0)));

async function gh(path, opts = {}) {
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}` + (opts.method ? '' : `?ref=${encodeURIComponent(cfg.branch)}&t=${Date.now()}`);
  const r = await fetch(url, {
    method: opts.method || 'GET',
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${cfg.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store'
  });
  if (!r.ok) {
    const err = new Error(r.status === 401 ? 'GitHub did not accept the token.' : r.status === 403 ? 'The token is missing write access to this repository.' : r.status === 404 ? 'Repository, branch or file not found.' : r.status === 409 || r.status === 422 ? 'conflict' : 'GitHub error ' + r.status);
    err.status = r.status; throw err;
  }
  return r.json();
}

function setState(msg, ok) { const s = $('#ghState'); s.textContent = msg; s.className = 'status ' + (ok === true ? 'ok' : ok === false ? 'bad' : ''); }

async function connect() {
  setState('Connecting…');
  try {
    const f = await gh(CONTENT);
    D = normalize(JSON.parse(b64dec(f.content))); sha = f.sha; dirty = false;
    setState(`Connected to ${cfg.owner}/${cfg.repo}`, true); $('#ghBox').open = false;
  } catch (x) {
    setState(x.message === 'conflict' ? 'Could not read content.' : x.message, false); $('#ghBox').open = true;
    await loadPublic();
  }
  render();
}

async function loadPublic() {
  try { const r = await fetch(CONTENT + '?v=' + Date.now(), { cache: 'no-store' }); if (r.ok) D = normalize(await r.json()); } catch (_) {}
}

async function publish(msg) {
  if (!cfg || !sha) { dirty = true; renderPending(); return false; }
  const body = () => ({ message: msg || 'Update app content from dashboard', content: b64enc(JSON.stringify(D, null, 2) + '\n'), sha, branch: cfg.branch });
  try {
    let res;
    try { res = await gh(CONTENT, { method: 'PUT', body: body() }); }
    catch (x) {
      if (x.message !== 'conflict') throw x;
      const latest = await gh(CONTENT); sha = latest.sha;           // someone else saved first: take the newest version id and retry once
      res = await gh(CONTENT, { method: 'PUT', body: body() });
    }
    sha = res.content.sha; dirty = false; renderPending();
    return true;
  } catch (x) { dirty = true; renderPending(); toast(x.message === 'conflict' ? 'Could not save. Reload and try again.' : x.message); return false; }
}

/* ---------- photos: shrink, then upload to images/uploads/ ---------- */
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
  const data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.onerror = rej; fr.readAsDataURL(blob); });
  return data;
}
async function uploadPhoto(file) {
  if (!cfg || !sha) throw new Error('Connect to GitHub first to upload photos.');
  toast('Uploading photo…');
  const content = await shrink(file);
  const d = new Date(), stamp = d.toISOString().slice(0, 10) + '-' + uid();
  const path = `images/uploads/${stamp}.jpg`;
  await gh(path, { method: 'PUT', body: { message: 'Add photo from dashboard', content, branch: cfg.branch } });
  return path;
}

/* ---------- dashboard UI ---------- */
function renderPending() {
  const p = $('#pending');
  p.classList.toggle('on', dirty);
  $('#pendingTxt').textContent = cfg && sha ? 'Some changes are not published yet.' : 'You are not connected to GitHub. Your changes are only in this browser: connect and publish, or download content.json and upload it to the data folder.';
  $('#publish').hidden = !(cfg && sha);
}

function render() {
  $('#dtabs').innerHTML = Object.keys(SCHEMA).map(k => `<button type="button" data-k="${k}" aria-pressed="${k === cur}">${e(SCHEMA[k].label)}</button>`).join('');
  const sc = SCHEMA[cur], isSite = cur === 'site', v = isSite ? D.site : (editId && D[cur].find(x => x.id === editId)) || {};
  $('#fTitle').textContent = isSite ? 'Ministry info & links' : (editId ? 'Edit ' : 'New ') + sc.one;
  $('#form').innerHTML = sc.f.map(([k, l, t, o]) => {
    const val = v[k] ?? (t === 'date' ? today() : '');
    if (t === 'textarea') return `<label>${e(l)}<textarea name="${k}">${e(val)}</textarea></label>`;
    if (t === 'select') return `<label>${e(l)}<select name="${k}">${o.map(x => `<option ${x === val ? 'selected' : ''}>${e(x)}</option>`).join('')}</select></label>`;
    if (t === 'image') return `<label>${e(l)}${img(val) ? `<img src="${e(img(val))}" alt="" style="width:96px;height:96px;object-fit:cover;border-radius:12px">` : ''}<input type="file" name="${k}" accept="image/*"><input type="hidden" name="${k}__path" value="${e(val)}"></label>`;
    return `<label>${e(l)}<input name="${k}" type="${t === 'date' ? 'date' : 'text'}" value="${e(val)}"></label>`;
  }).join('') + `<div class="btns"><button class="btn" type="submit">${isSite ? 'Save info' : editId ? 'Save changes' : 'Post it'}</button>${editId ? '<button class="btn ghost" type="button" id="cancel">Cancel</button>' : ''}</div>`;
  $('#items').innerHTML = isSite
    ? '<p style="color:var(--mute)">Links you add here power the Let’s Connect buttons and the YouTube channel button.</p>'
    : (D[cur].length ? byDate(D[cur], -1).map(x => `<div class="it">${img(x.img) ? `<img src="${e(img(x.img))}" alt="">` : ''}<span class="n">${e(sc.name(x))}</span><button class="btn sm ghost" data-ed="${e(x.id)}">Edit</button><button class="btn sm dark" data-del="${e(x.id)}">Delete</button></div>`).join('') : '<p style="color:var(--mute)">Nothing here yet.</p>');
  renderPending();
}

$('#dtabs').addEventListener('click', ev => { const b = ev.target.closest('[data-k]'); if (b) { cur = b.dataset.k; editId = null; render(); } });
$('#form').addEventListener('click', ev => { if (ev.target.id === 'cancel') { editId = null; render(); } });

$('#items').addEventListener('click', async ev => {
  const ed = ev.target.closest('[data-ed]'), del = ev.target.closest('[data-del]');
  if (ed) { editId = ed.dataset.ed; render(); $('#form').scrollIntoView({ behavior: 'smooth' }); return; }
  if (!del || busy) return;
  if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Tap to confirm'; setTimeout(() => { del.dataset.sure = ''; del.textContent = 'Delete'; }, 3000); return; }
  busy = true;
  const before = D[cur];
  D[cur] = D[cur].filter(x => x.id !== del.dataset.del);
  const ok = await publish('Remove ' + SCHEMA[cur].one + ' from dashboard');
  if (ok) toast('Deleted. The app updates in about a minute.'); else if (cfg && sha) D[cur] = before;
  busy = false; render();
});

$('#form').addEventListener('submit', async ev => {
  ev.preventDefault(); if (busy) return; busy = true;
  const fm = new FormData(ev.target), out = {};
  try {
    for (const [k, , t] of SCHEMA[cur].f) {
      if (t === 'image') {
        const f = fm.get(k); let p = String(fm.get(k + '__path') || '');
        if (f && f.size) p = await uploadPhoto(f);
        out[k] = p;
      } else out[k] = String(fm.get(k) || '').trim();
    }
    if (cur === 'gallery' && !out.img) throw new Error('Choose a photo first.');
    if (cur !== 'site' && cur !== 'gallery' && !out.title && !out.name) throw new Error('Add a title first.');
    if (cur === 'site') D.site = out;
    else if (editId) D[cur] = D[cur].map(x => x.id === editId ? { ...out, id: editId } : x);
    else D[cur] = [...D[cur], { ...out, id: uid() }];
    const ok = await publish((editId ? 'Update ' : 'Add ') + SCHEMA[cur].one + ' from dashboard');
    toast(ok ? 'Published! The app updates in about a minute.' : 'Saved in this browser. Publish when connected.');
    editId = null; render();
  } catch (x) { toast(x.message || 'Could not save. Try again.'); }
  busy = false;
});

$('#publish').addEventListener('click', async () => { if (busy) return; busy = true; if (await publish('Update app content from dashboard')) toast('Published!'); busy = false; });
$('#download').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 2) + '\n'], { type: 'application/json' }));
  a.download = 'content.json'; document.body.appendChild(a); a.click(); a.remove();
});

$('#ghForm').addEventListener('submit', async ev => {
  ev.preventDefault();
  const fm = new FormData(ev.target);
  cfg = { owner: String(fm.get('owner')).trim(), repo: String(fm.get('repo')).trim(), branch: String(fm.get('branch')).trim() || 'main', token: String(fm.get('token')).trim() };
  saveCfg(cfg); ev.target.token.value = '';
  await connect();
});
$('#ghForget').addEventListener('click', () => { try { localStorage.removeItem(KEY); } catch (_) {} cfg = null; sha = null; setState('Not connected', false); $('#ghForm').reset(); renderPending(); });

/* ---------- start ---------- */
(async () => {
  cfg = loadCfg();
  if (cfg) {
    const f = $('#ghForm'); f.owner.value = cfg.owner; f.repo.value = cfg.repo; f.branch.value = cfg.branch;
    await connect();
  } else {
    // Guess owner/repo from a github.io address.
    const m = /^([\w-]+)\.github\.io$/i.exec(location.hostname);
    if (m) { $('#ghForm').owner.value = m[1]; const r = location.pathname.split('/').filter(Boolean)[0]; if (r && !/\.html$/.test(r)) $('#ghForm').repo.value = r; }
    setState('Not connected', false); $('#ghBox').open = true;
    await loadPublic(); render();
  }
})();
}

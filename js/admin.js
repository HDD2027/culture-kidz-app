/* Culture Kidz Team Dashboard (admin.html).
   Team members sign in with Netlify Identity. Saves go through Netlify functions,
   which hold the GitHub token on the server, so nothing secret is kept in the browser. */
'use strict';
(() => {
  const { $, CLASSES, GROUPS, KORNER_SECTIONS, uid, fmtDate, fmtTime } = CK;
  const LISTS = ['slides', 'leaders', 'korner', 'tapin', 'word', 'announcements', 'events', 'messages', 'kids'];
  const AUTH_KEY = 'ck-auth';
  const IDENTITY = '/.netlify/identity';
  const FN = '/.netlify/functions/';
  let auth = null;              // { access, refresh }
  let data = null;              // latest content.json
  let sha = null;               // version of content.json (needed to save)
  let currentTab = 'info';

  /* ---------- helpers ---------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : String(v));
    }
    for (const c of kids.flat()) {
      if (c == null || c === false) continue;
      el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  const toast = msg => {
    const t = h('div', { class: 'toast', role: 'status', text: msg });
    document.body.append(t);
    setTimeout(() => t.remove(), 4000);
  };
  const READY = 'Signed in. Changes go live on the app in about 1–2 minutes.';
  const setStatus = msg => { const s = $('#status'); if (s) s.textContent = msg; };
  const readAsBase64 = blob => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error('Could not read the photo'));
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.readAsDataURL(blob);
  });

  /* ---------- sign-in (Netlify Identity) ---------- */
  function saveAuth(tok) {
    auth = { access: tok.access_token, refresh: tok.refresh_token || (auth && auth.refresh) };
    sessionStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  }
  function clearAuth() {
    auth = null;
    sessionStorage.removeItem(AUTH_KEY);
  }
  async function identity(path, opts = {}) {
    const res = await fetch(IDENTITY + path, { ...opts, headers: { ...(opts.headers || {}) } });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(body.error_description || body.msg || body.message || 'Sign-in failed. Please check your details.');
      err.status = res.status;
      throw err;
    }
    return body;
  }
  async function signIn(email, password) {
    const tok = await identity('/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'password', username: email, password })
    });
    saveAuth(tok);
  }
  async function refreshSession() {
    if (!auth || !auth.refresh) return false;
    try {
      const tok = await identity('/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: auth.refresh })
      });
      saveAuth(tok);
      return true;
    } catch (e) { return false; }
  }

  // Calls a Netlify function with the signed-in token. Refreshes the session once if it has expired.
  async function fn(name, opts = {}, retried = false) {
    if (!auth) throw Object.assign(new Error('Please sign in.'), { status: 401 });
    const res = await fetch(FN + name, {
      ...opts,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + auth.access, ...(opts.headers || {}) }
    });
    if (res.status === 401 && !retried && await refreshSession()) return fn(name, opts, true);
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(body.error || 'Something went wrong. Please try again.');
      err.status = res.status;
      throw err;
    }
    return body;
  }

  /* ---------- content ---------- */
  async function readContent() {
    const r = await fn('content');
    sha = r.sha;
    data = r.content;
    LISTS.forEach(k => { data[k] = data[k] || []; });
    data.site = data.site || {};
    return data;
  }
  // Read the latest content, apply the change, and save. Retries once if someone else saved first.
  async function commit(message, mutate) {
    for (let attempt = 0; attempt < 2; attempt++) {
      await readContent();
      mutate(data);
      try {
        const r = await fn('save', { method: 'POST', body: JSON.stringify({ content: data, sha, message }) });
        sha = r.sha || sha;
        return;
      } catch (err) {
        if (err.status !== 409 || attempt === 1) throw err;
      }
    }
  }

  /* ---------- photos ---------- */
  function shrinkToBlob(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('File read failed'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Could not read that image'));
        img.onload = () => {
          let max = 1400, q = 0.85;
          const attempt = () => {
            const s = Math.min(1, max / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(img.width * s));
            c.height = Math.max(1, Math.round(img.height * s));
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0, c.width, c.height);
            c.toBlob(blob => {
              if (!blob) { reject(new Error('Could not prepare the photo')); return; }
              if (blob.size <= 600 * 1024 || max <= 500) { resolve(blob); return; }
              max = Math.round(max * 0.8); q = Math.max(0.6, q - 0.1);
              attempt();
            }, 'image/jpeg', q);
          };
          attempt();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  async function uploadBlob(blob) {
    const path = 'images/uploads/' + uid().toLowerCase().replace(/[^a-z0-9-]/g, '') + '.jpg';
    const base64 = await readAsBase64(blob);
    const r = await fn('upload', { method: 'POST', body: JSON.stringify({ path, base64 }) });
    return r.path;
  }

  /* ---------- screens ---------- */
  function showLogin() {
    $('#dash').hidden = true;
    $('#invite-panel').hidden = true;
    $('#login-panel').hidden = false;
  }
  function showDashboard() {
    $('#login-panel').hidden = true;
    $('#invite-panel').hidden = true;
    $('#dash').hidden = false;
    setStatus(READY);
    buildTabs();
  }

  // An invitation or password-reset link arrives with a token in the address.
  function pendingToken() {
    const p = new URLSearchParams(location.hash.replace(/^#/, ''));
    const invite = p.get('invite_token'), recovery = p.get('recovery_token');
    if (!invite && !recovery) return null;
    history.replaceState(null, '', location.pathname);
    return invite ? { token: invite, kind: 'invite' } : { token: recovery, kind: 'recovery' };
  }
  async function setPassword(token, password) {
    await identity('/user', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({ password })
    });
  }

  /* ---------- tabs ---------- */
  const TABS = [
    ['info', 'Ministry info'], ['slides', 'Home Slides'], ['leaders', 'Leaders'], ['korner', 'Culture Korner'],
    ['tapin', 'Tap In With Pastor B'], ['word', 'Getting in the Word'], ['announcements', 'Announcements'],
    ['events', 'Engagements'], ['messages', 'Messages'], ['kids', 'Children'], ['checkins', 'Check-ins']
  ];
  function buildTabs() {
    const tabs = h('div', { class: 'actions' });
    const body = $('#body');
    const open = k => {
      currentTab = k;
      [...tabs.children].forEach((b, i) => { b.className = TABS[i][0] === k ? 'btn' : 'btn ghost'; });
      body.replaceChildren(panel(k));
    };
    tabs.append(...TABS.map(([k, label]) => h('button', { type: 'button', text: label, onclick: () => open(k) })));
    $('#tabs').replaceChildren(tabs);
    open(currentTab);
  }
  function panel(k) {
    if (k === 'info') return infoPanel();
    if (k === 'checkins') return checkinsPanel();
    return collectionPanel(k);
  }

  /* ---------- ministry info ---------- */
  function infoPanel() {
    const s = data.site;
    const fields = {
      welcomeTitle: ['Welcome heading', 'input', s.welcomeTitle],
      welcome: ['Welcome text', 'textarea', s.welcome],
      intro: ['Intro text', 'textarea', s.intro],
      address: ['Church address', 'input', s.address],
      mapUrl: ['Map link (https://…)', 'input', s.mapUrl],
      facebook: ['Facebook link', 'input', (s.social || {}).facebook],
      instagram: ['Instagram link', 'input', (s.social || {}).instagram],
      tiktok: ['TikTok link', 'input', (s.social || {}).tiktok],
      youtube: ['YouTube link', 'input', (s.social || {}).youtube]
    };
    const inputs = {};
    const grid = Object.entries(fields).map(([k, [label, type, val]]) => {
      const el = type === 'textarea' ? h('textarea', { rows: 4 }) : h('input', {});
      el.value = val || '';
      inputs[k] = el;
      return h('div', {}, h('label', { text: label }), el);
    });
    const save = () => run(async () => {
      await commit('Update ministry info', d => {
        d.site.welcomeTitle = inputs.welcomeTitle.value.trim();
        d.site.welcome = inputs.welcome.value.trim();
        d.site.intro = inputs.intro.value.trim();
        d.site.address = inputs.address.value.trim();
        d.site.mapUrl = inputs.mapUrl.value.trim();
        d.site.social = {
          facebook: inputs.facebook.value.trim(), instagram: inputs.instagram.value.trim(),
          tiktok: inputs.tiktok.value.trim(), youtube: inputs.youtube.value.trim()
        };
      });
      toast('Saved. The app updates in about 1–2 minutes.');
    });
    return h('div', { class: 'card' },
      h('h3', { text: 'Ministry info' }),
      h('div', { class: 'grid2' }, grid),
      h('div', { style: 'margin-top:10px' }, h('button', { class: 'btn', type: 'button', text: 'Save', onclick: save }))
    );
  }

  /* ---------- collections ---------- */
  const MANAGERS = {
    slides: { title: 'Home Slides', key: 'caption', list: 'slides', line: () => 'Gallery slideshow',
      fields: [{ k: 'caption', label: 'Caption' }, { k: 'image', label: 'Photo', type: 'image', required: true }] },
    leaders: { title: 'Leaders', key: 'name', list: 'leaders', line: d => [d.group, d.title].filter(Boolean).join(' · '),
      fields: [{ k: 'name', label: 'Name', required: true }, { k: 'title', label: 'Title' },
        { k: 'group', label: 'Group', type: 'select', options: GROUPS }, { k: 'image', label: 'Photo (optional)', type: 'image' }] },
    korner: { title: 'Culture Korner', key: 'title', list: 'korner', line: d => d.section || '',
      fields: [{ k: 'title', label: 'Title', required: true }, { k: 'section', label: 'Section', type: 'select', options: KORNER_SECTIONS, required: true },
        { k: 'image', label: 'Photo (optional)', type: 'image' }, { k: 'link', label: 'Video link (YouTube, Facebook, Instagram or TikTok)', type: 'url' }],
      bulk: [
        { kind: 'photos', heading: 'Add Sunday worship photos (many at once)', button: 'Upload photos',
          fixed: { section: 'Weekly Photos' }, titleLabel: 'Caption for all photos (optional)' },
        { kind: 'links', heading: 'Add Sunday worship video clips (many at once)', button: 'Add video clips',
          fixed: { section: 'Weekly Video Clips' }, titleLabel: 'Title for the clips (optional)', untitled: 'Sunday worship clip',
          hint: 'Upload each clip to YouTube (set to Unlisted), then paste one link per line below. Video files are too large to store in this app.' }
      ] },
    tapin: { title: 'Tap In With Pastor B', key: 'title', list: 'tapin', line: d => fmtDate(d.date),
      fields: [{ k: 'title', label: 'Episode title', required: true }, { k: 'date', label: 'Date', type: 'date' },
        { k: 'body', label: 'Description (optional)', type: 'textarea' },
        { k: 'link', label: 'Video link (YouTube, Facebook, Instagram or TikTok)', type: 'url', required: true },
        { k: 'image', label: 'Thumbnail photo (optional)', type: 'image' }] },
    word: { title: 'Getting in the Word', key: 'title', list: 'word', line: d => d.scripture || fmtDate(d.created),
      fields: [{ k: 'title', label: 'Title', required: true }, { k: 'scripture', label: 'Scripture reference (e.g., Psalm 23:1)' },
        { k: 'body', label: 'Encouragement', type: 'textarea' },
        { k: 'image', label: 'Graphic or photo (optional)', type: 'image' }, { k: 'link', label: 'Video link (optional)', type: 'url' }],
      bulk: [
        { kind: 'photos', heading: 'Add daily graphics (many at once)', button: 'Upload graphics',
          fixed: {}, titleLabel: 'Title for all graphics (optional)',
          extra: [{ k: 'scripture', label: 'Scripture reference for all (optional)' }] }
      ] },
    announcements: { title: 'Announcements', key: 'title', list: 'announcements', line: d => fmtDate(d.created),
      fields: [{ k: 'title', label: 'Headline', required: true }, { k: 'body', label: 'Announcement details', type: 'textarea' },
        { k: 'image', label: 'Photo (optional)', type: 'image' }] },
    events: { title: 'Engagements', key: 'title', list: 'events', line: d => fmtDate(d.date),
      fields: [{ k: 'title', label: 'Engagement', required: true }, { k: 'date', label: 'Date', type: 'date' },
        { k: 'details', label: 'Details', type: 'textarea' }, { k: 'image', label: 'Photo (optional)', type: 'image' },
        { k: 'link', label: 'Link (optional)', type: 'url' }] },
    messages: { title: 'Messages', key: 'body', list: 'messages', line: d => fmtDate(d.created) + (d.created ? ' · ' + fmtTime(d.created) : ''),
      fields: [{ k: 'body', label: 'Message (appears like a text in the app)', type: 'textarea', required: true },
        { k: 'image', label: 'Photo (optional)', type: 'image' }] },
    kids: { title: 'Children (check-in list)', key: 'name', list: 'kids',
      line: d => [CLASSES[d.classKey] && CLASSES[d.classKey].label, d.age && ('Age ' + d.age), d.grade && ('Grade ' + d.grade)].filter(Boolean).join(' · '),
      fields: [{ k: 'name', label: 'Child’s name (first name and last initial is enough)', required: true }, { k: 'age', label: 'Age', type: 'number' },
        { k: 'grade', label: 'Grade' }, { k: 'classKey', label: 'Class', type: 'select', required: true,
          options: Object.entries(CLASSES).map(([k, c]) => [k, c.label]) }] }
  };
  function opts(list) { return list.map(o => Array.isArray(o) ? o : [o, o]); }

  function collectionPanel(key) {
    const def = MANAGERS[key];
    const pending = {};
    let editing = null;
    const heading = h('h3', { text: def.title + ' — add new' });
    const submitBtn = h('button', { class: 'btn', type: 'submit', text: 'Save' });
    const cancelBtn = h('button', { class: 'btn ghost', type: 'button', text: 'Cancel edit', style: 'display:none', onclick: () => resetForm() });
    const resetForm = () => {
      editing = null; form.reset();
      Object.keys(pending).forEach(k => delete pending[k]);
      form.querySelectorAll('img').forEach(i => { i.removeAttribute('src'); i.style.display = 'none'; });
      heading.textContent = def.title + ' — add new';
      submitBtn.textContent = 'Save'; cancelBtn.style.display = 'none';
    };
    const startEdit = d => {
      editing = d;
      Object.keys(pending).forEach(k => delete pending[k]);
      for (const f of def.fields) {
        if (f.type === 'image') {
          const im = form.querySelector(`img[data-k="${f.k}"]`);
          if (CK.img(d[f.k])) { im.src = d[f.k]; im.style.display = 'block'; } else { im.removeAttribute('src'); im.style.display = 'none'; }
          continue;
        }
        form.querySelector(`[name="${f.k}"]`).value = d[f.k] == null ? '' : String(d[f.k]);
      }
      heading.textContent = 'Edit: ' + (d[def.key] || 'item');
      submitBtn.textContent = 'Update'; cancelBtn.style.display = '';
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const form = h('form', { class: 'card', style: 'margin-bottom:22px', onsubmit: async e => {
      e.preventDefault();
      const item = {};
      for (const f of def.fields) {
        if (f.type === 'image') {
          const existing = editing && CK.img(editing[f.k]) ? editing[f.k] : '';
          if (f.required && !pending[f.k] && !existing) { toast('Please add a photo'); return; }
          if (pending[f.k]) item[f.k] = pending[f.k];
          else if (existing) item[f.k] = existing;
          continue;
        }
        const el = form.querySelector(`[name="${f.k}"]`);
        const v = el.value.trim();
        if (f.required && !v) { toast(f.label + ' is required'); el.focus(); return; }
        item[f.k] = f.type === 'number' && v ? Number(v) : v;
      }
      await run(async () => {
        if (editing) {
          const id = editing.id, created = editing.created;
          await commit('Update ' + def.title, d => {
            const i = d[def.list].findIndex(x => x.id === id);
            if (i >= 0) d[def.list][i] = { ...item, id, created };
          });
          toast('Updated. The app refreshes in about 1–2 minutes.');
        } else {
          await commit('Add to ' + def.title, d => {
            d[def.list].push({ ...item, id: uid(), created: new Date().toISOString() });
          });
          toast('Saved. The app updates in about 1–2 minutes.');
        }
        resetForm();
      });
    } },
      heading,
      def.fields.map(f => fieldFor(f, pending)),
      h('div', { style: 'margin-top:8px' }, submitBtn, cancelBtn)
    );

    const list = h('div', { class: 'grid' });
    list.replaceChildren(...(data[def.list].length
      ? data[def.list].map(d => itemCard(def, d, startEdit))
      : [h('p', { class: 'note', text: 'Nothing added yet.' })]));
    return h('div', {}, form,
      (def.bulk || []).map(cfg => bulkCard(def, cfg)),
      h('h3', { text: 'Current items' }), list,
      h('p', { class: 'note', text: 'Use Edit to change an item, or Delete to remove it.' }));
  }

  // Many photos or many video links at once. Each one becomes its own item in the list.
  function bulkCard(def, cfg) {
    const title = h('input', { type: 'text', placeholder: cfg.titleLabel || 'Title (optional)' });
    const extras = {};
    const extraRows = (cfg.extra || []).map(f => {
      const el = h('input', { type: 'text', placeholder: f.label });
      extras[f.k] = el;
      return h('div', {}, h('label', { text: f.label }), el);
    });
    const isPhotos = cfg.kind === 'photos';
    const picker = isPhotos
      ? h('input', { type: 'file', accept: 'image/*', multiple: true })
      : h('textarea', { rows: 5, placeholder: 'https://youtu.be/…\nhttps://youtu.be/… (one link per line)' });
    const go = h('button', { class: 'btn', type: 'button', text: cfg.button });

    const addItems = async (items, what) => {
      await run(async () => {
        await commit('Add ' + what + ' to ' + def.title, d => { items(d); });
        toast('Added ' + what + '. The app updates in about 1–2 minutes.');
      });
    };

    go.addEventListener('click', async () => {
      const shared = { ...cfg.fixed };
      for (const [k, el] of Object.entries(extras)) shared[k] = el.value.trim();
      const caption = title.value.trim();
      if (isPhotos) {
        const files = [...picker.files];
        if (!files.length) { toast('Choose one or more photos first'); return; }
        go.disabled = true;
        try {
          const paths = [];
          for (let i = 0; i < files.length; i++) {
            setStatus(`Preparing photo ${i + 1} of ${files.length}…`);
            const blob = await shrinkToBlob(files[i]);
            setStatus(`Uploading photo ${i + 1} of ${files.length}…`);
            paths.push(await uploadBlob(blob));
          }
          const base = Date.now();
          await addItems(d => {
            paths.forEach((p, i) => d[def.list].push({
              ...shared, title: caption, image: p, id: uid(), created: new Date(base + i).toISOString()
            }));
          }, paths.length + (paths.length === 1 ? ' photo' : ' photos'));
          picker.value = '';
        } catch (err) {
          toast(err.message);
          setStatus(READY);
        } finally { go.disabled = false; }
      } else {
        const lines = picker.value.split(/\n+/).map(s => s.trim()).filter(Boolean);
        if (!lines.length) { toast('Paste at least one video link'); return; }
        const bad = lines.filter(u => !CK.safe(u));
        if (bad.length) { toast('Each link must start with https:// (check ' + bad.length + ' line' + (bad.length > 1 ? 's' : '') + ')'); return; }
        const base = Date.now();
        await addItems(d => {
          lines.forEach((u, i) => d[def.list].push({
            ...shared,
            title: (caption || cfg.untitled || 'Video clip') + (lines.length > 1 ? ' ' + (i + 1) : ''),
            link: u, id: uid(), created: new Date(base + i).toISOString()
          }));
        }, lines.length + (lines.length === 1 ? ' video clip' : ' video clips'));
        picker.value = '';
      }
    });

    return h('div', { class: 'bulk' },
      h('h3', { text: cfg.heading }),
      cfg.hint ? h('p', { class: 'note', text: cfg.hint }) : null,
      h('div', { class: 'row' },
        h('div', {}, h('label', { text: cfg.titleLabel || 'Title (optional)' }), title),
        extraRows.length ? h('div', {}, extraRows) : null),
      h('label', { text: isPhotos ? 'Photos' : 'Video links' }), picker,
      h('div', { style: 'margin-top:8px' }, go));
  }

  function fieldFor(f, pending) {
    if (f.type === 'image') {
      const preview = h('img', { class: 'thumb', alt: '', 'data-k': f.k, style: 'display:none;max-width:260px' });
      const input = h('input', { type: 'file', accept: 'image/*', onchange: async e => {
        const file = e.target.files[0];
        if (!file) return;
        setStatus('Preparing photo…');
        try {
          const blob = await shrinkToBlob(file);
          setStatus('Uploading photo…');
          pending[f.k] = await uploadBlob(blob);
          preview.src = URL.createObjectURL(blob);
          preview.style.display = 'block';
          setStatus('Photo ready. Tap Save to publish it.');
        } catch (err) {
          toast(err.message);
          e.target.value = '';
          setStatus(READY);
        }
      } });
      return h('div', {}, h('label', { text: f.label }), input, preview);
    }
    let el;
    if (f.type === 'textarea') el = h('textarea', { name: f.k, rows: 4 });
    else if (f.type === 'select') el = h('select', { name: f.k }, [h('option', { value: '', text: 'Choose…' })].concat(opts(f.options).map(([v, l]) => h('option', { value: v, text: l }))));
    else el = h('input', { name: f.k, type: f.type || 'text', min: f.type === 'number' ? '0' : null });
    return h('div', {}, h('label', { text: f.label }), el);
  }

  const shorten = v => { const s = String(v || '').trim(); return s.length > 80 ? s.slice(0, 80) + '…' : s; };

  function itemCard(def, d, onEdit) {
    const arm = h('button', { class: 'btn danger', type: 'button', text: 'Delete' });
    arm.addEventListener('click', async () => {
      if (!arm.dataset.armed) {
        arm.dataset.armed = '1'; arm.textContent = 'Tap again to delete';
        setTimeout(() => { delete arm.dataset.armed; arm.textContent = 'Delete'; }, 4000);
        return;
      }
      await run(async () => {
        await commit('Remove from ' + def.title, dd => { dd[def.list] = dd[def.list].filter(x => x.id !== d.id); });
        toast('Deleted');
      });
    });
    const editBtn = h('button', { class: 'btn ghost', type: 'button', text: 'Edit', onclick: () => onEdit(d) });
    return h('div', { class: 'card' },
      CK.img(d.image) ? h('img', { class: 'thumb', src: CK.img(d.image), alt: '' }) : null,
      h('h3', { text: shorten(d[def.key]) || 'Untitled', style: 'font-size:20px' }),
      h('p', { class: 'muted', text: def.line(d) }),
      h('div', { class: 'actions' }, editBtn, arm)
    );
  }

  /* ---------- check-in report ---------- */
  function checkinsPanel() {
    return h('div', { class: 'card' },
      h('h3', { text: 'Check-in report' }),
      h('p', { text: 'Check-ins and new registrations are sent to Netlify Forms, so they stay private and are not stored in this repository.' }),
      h('ol', {},
        h('li', {}, 'Open your Netlify site dashboard, then go to Forms.'),
        h('li', {}, 'Open “checkin” to see each day’s check-ins, or “registration” for new families.'),
        h('li', {}, 'Use Netlify’s export option to save a spreadsheet.')),
      h('p', { class: 'note', text: 'Children added at check-in appear there as “new children”. Add them to the Children list in this Dashboard when you’re ready.' }),
      h('a', { class: 'btn blue', href: 'https://app.netlify.com/', target: '_blank', rel: 'noopener', text: 'Open Netlify' })
    );
  }

  /* ---------- running actions with feedback ---------- */
  async function run(fn) {
    try {
      setStatus('Saving…');
      await fn();
      setStatus(READY);
      $('#body').replaceChildren(panel(currentTab));
    } catch (err) {
      setStatus(READY);
      if (err.status === 401) { clearAuth(); showLogin(); toast('Your sign-in has ended. Please sign in again.'); return; }
      toast('Save failed: ' + err.message);
    }
  }

  /* ---------- boot ---------- */
  function boot() {
    $('#login-form').addEventListener('submit', async e => {
      e.preventDefault();
      try {
        await signIn($('#l-email').value.trim(), $('#l-pass').value);
        await readContent();
        showDashboard();
      } catch (err) { toast(err.message); }
    });
    $('#l-forgot').addEventListener('click', async () => {
      const email = $('#l-email').value.trim();
      if (!email) { toast('Type your email first, then tap Forgot password'); return; }
      try {
        await identity('/recover', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
        toast('If that email is on the team, a reset link is on its way.');
      } catch (err) { toast(err.message); }
    });
    let pending = null;
    $('#invite-form').addEventListener('submit', async e => {
      e.preventDefault();
      try {
        await setPassword(pending.token, $('#i-pass').value);
        pending = null;
        toast('Password saved. Please sign in.');
        showLogin();
      } catch (err) { toast(err.message); }
    });
    $('#signout').addEventListener('click', () => { clearAuth(); showLogin(); toast('Signed out.'); });

    const t = pendingToken();
    if (t) {
      pending = t;
      $('#login-panel').hidden = true;
      $('#invite-panel').hidden = false;
      return;
    }
    try { auth = JSON.parse(sessionStorage.getItem(AUTH_KEY) || 'null'); } catch (e) { auth = null; }
    if (auth) {
      readContent().then(showDashboard).catch(() => { clearAuth(); showLogin(); });
      return;
    }
    showLogin();
  }
  boot();
})();

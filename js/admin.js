/* Culture Kidz Dashboard (admin.html): edits data/content.json and uploads photos to images/uploads/
   through the GitHub API, using a personal access token saved only in this browser. */
'use strict';
(() => {
  const { $, esc, CLASSES, GROUPS, KORNER_SECTIONS, uid } = CK;
  const KEY = 'ck-dashboard-config';
  let cfg = null;               // { owner, repo, branch, token }
  let data = null;              // latest content.json
  let sha = null;               // sha of content.json on GitHub (needed to save)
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
  const setStatus = msg => { $('#status').textContent = msg; };
  const b64 = str => {
    const bytes = new TextEncoder().encode(str);
    let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin);
  };
  const fromB64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
  const bufToB64 = buf => {
    const bytes = new Uint8Array(buf); let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  };

  /* ---------- GitHub API ---------- */
  function apiUrl(path) {
    return `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}`;
  }
  async function gh(url, opts = {}) {
    const res = await fetch(url, {
      ...opts,
      headers: {
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Authorization': 'Bearer ' + cfg.token,
        ...(opts.headers || {})
      }
    });
    if (!res.ok) {
      let msg = 'GitHub error ' + res.status;
      try { msg = (await res.json()).message || msg; } catch (e) { /* keep default */ }
      const err = new Error(msg); err.status = res.status; throw err;
    }
    return res.json();
  }
  async function readContent() {
    const file = await gh(apiUrl('data/content.json') + '?ref=' + encodeURIComponent(cfg.branch));
    sha = file.sha;
    data = JSON.parse(fromB64(file.content));
    ['slides', 'leaders', 'korner', 'word', 'events', 'kids'].forEach(k => { data[k] = data[k] || []; });
    data.site = data.site || {};
    return data;
  }
  async function putFile(path, text, message, fileSha) {
    const body = { message, content: b64(text), branch: cfg.branch };
    if (fileSha) body.sha = fileSha;
    return gh(apiUrl(path), { method: 'PUT', body: JSON.stringify(body) });
  }
  // Read the latest content, apply the change, and save. Retries once if someone else saved first.
  async function commit(message, mutate) {
    for (let attempt = 0; attempt < 2; attempt++) {
      await readContent();
      mutate(data);
      try {
        const res = await putFile('data/content.json', JSON.stringify(data, null, 2) + '\n', message, sha);
        sha = res.content.sha;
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

  /* ---------- connection ---------- */
  function loadConfig() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  async function connect() {
    const c = {
      owner: $('#c-owner').value.trim(), repo: $('#c-repo').value.trim(),
      branch: $('#c-branch').value.trim() || 'main', token: $('#c-token').value.trim()
    };
    if (!c.owner || !c.repo || !c.token) { toast('Please fill in the username, repository and token'); return; }
    cfg = c;
    try {
      await readContent();
      localStorage.setItem(KEY, JSON.stringify(cfg));
      showDashboard();
    } catch (err) {
      cfg = null;
      toast('Could not connect: ' + err.message);
    }
  }
  function showDashboard() {
    $('#connect-panel').hidden = true;
    $('#dash').hidden = false;
    setStatus('Connected to ' + cfg.owner + '/' + cfg.repo + ' (' + cfg.branch + '). Changes go live on the app in about 1–2 minutes.');
    buildTabs();
  }

  /* ---------- tabs ---------- */
  const TABS = [
    ['info', 'Ministry info'], ['slides', 'Home Slides'], ['leaders', 'Leaders'], ['korner', 'Culture Korner'],
    ['word', 'Getting the Word'], ['events', 'Events'], ['kids', 'Children'], ['checkins', 'Check-ins']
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
    open('info');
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
    const save = async () => {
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
    };
    return h('div', { class: 'card' },
      h('h3', { text: 'Ministry info' }),
      h('div', { class: 'grid2' }, grid),
      h('div', { style: 'margin-top:10px' }, h('button', { class: 'btn', type: 'button', text: 'Save', onclick: () => run(save) }))
    );
  }

  /* ---------- collections ---------- */
  const MANAGERS = {
    slides: { title: 'Home Slides', key: 'caption', list: 'slides', photo: true, line: () => 'Gallery slideshow',
      fields: [{ k: 'caption', label: 'Caption' }, { k: 'image', label: 'Photo', type: 'image', required: true }] },
    leaders: { title: 'Leaders', key: 'name', list: 'leaders', photo: true, line: d => [d.group, d.title].filter(Boolean).join(' · '),
      fields: [{ k: 'name', label: 'Name', required: true }, { k: 'title', label: 'Title' },
        { k: 'group', label: 'Group', type: 'select', options: GROUPS }, { k: 'image', label: 'Photo (optional)', type: 'image' }] },
    korner: { title: 'Culture Korner', key: 'title', list: 'korner', photo: true, line: d => d.section || '',
      fields: [{ k: 'title', label: 'Title', required: true }, { k: 'section', label: 'Section', type: 'select', options: KORNER_SECTIONS, required: true },
        { k: 'image', label: 'Photo (optional)', type: 'image' }, { k: 'link', label: 'Video link (YouTube, Facebook, Instagram or TikTok)', type: 'url' }] },
    word: { title: 'Getting the Word', key: 'title', list: 'word', photo: true, line: d => (d.body || '').slice(0, 90),
      fields: [{ k: 'title', label: 'Title', required: true }, { k: 'body', label: 'Message', type: 'textarea' },
        { k: 'image', label: 'Photo (optional)', type: 'image' }, { k: 'link', label: 'Video link (optional)', type: 'url' }] },
    events: { title: 'Upcoming Events', key: 'title', list: 'events', photo: true, line: d => d.date || '',
      fields: [{ k: 'title', label: 'Event', required: true }, { k: 'date', label: 'Date', type: 'date' },
        { k: 'details', label: 'Details', type: 'textarea' }, { k: 'image', label: 'Photo (optional)', type: 'image' },
        { k: 'link', label: 'Link (optional)', type: 'url' }] },
    kids: { title: 'Children (check-in list)', key: 'name', list: 'kids', photo: false,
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

    // Uploads go to GitHub before the form saves, so the saved item always has a working path.
    const list = h('div', { class: 'grid' });
    const render = () => {
      list.replaceChildren(...(data[def.list].length
        ? data[def.list].map(d => itemCard(key, def, d, startEdit))
        : [h('p', { class: 'note', text: 'Nothing added yet.' })]));
    };
    render();
    return h('div', {}, form, h('h3', { text: 'Current items' }), list, h('p', { class: 'note', text: 'Tip: use Edit to change an item, or Delete to remove it.' }));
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
          pending[f.k] = await uploadBlob(blob);
          preview.src = URL.createObjectURL(blob);
          preview.style.display = 'block';
          setStatus('Photo ready. Tap Save to publish it.');
        } catch (err) { toast(err.message); e.target.value = ''; setStatus('Connected.'); }
      } });
      return h('div', {}, h('label', { text: f.label }), input, preview);
    }
    let el;
    if (f.type === 'textarea') el = h('textarea', { name: f.k, rows: 4 });
    else if (f.type === 'select') el = h('select', { name: f.k }, [h('option', { value: '', text: 'Choose…' })].concat(opts(f.options).map(([v, l]) => h('option', { value: v, text: l }))));
    else el = h('input', { name: f.k, type: f.type || 'text', min: f.type === 'number' ? '0' : null });
    return h('div', {}, h('label', { text: f.label }), el);
  }
  async function uploadBlob(blob) {
    const path = 'images/uploads/' + uid() + '.jpg';
    const buf = await blob.arrayBuffer();
    await gh(apiUrl(path), { method: 'PUT', body: JSON.stringify({ message: 'Add photo', content: bufToB64(buf), branch: cfg.branch }) });
    return path;
  }

  function itemCard(key, def, d, onEdit) {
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
      h('h3', { text: d[def.key] || 'Untitled', style: 'font-size:20px' }),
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
      setStatus('Connected to ' + cfg.owner + '/' + cfg.repo + ' (' + cfg.branch + ').');
      $('#body').replaceChildren(panel(currentTab));   // show the saved list
    } catch (err) {
      setStatus('Connected to ' + cfg.owner + '/' + cfg.repo + ' (' + cfg.branch + ').');
      toast(err.status === 401 || err.status === 403 ? 'The access token was refused. Check it has Contents: read and write.' : 'Save failed: ' + err.message);
    }
  }

  /* ---------- boot ---------- */
  function boot() {
    const saved = loadConfig();
    $('#c-save').addEventListener('click', connect);
    $('#c-forget').addEventListener('click', () => {
      localStorage.removeItem(KEY);
      cfg = null;
      $('#dash').hidden = true;
      $('#connect-panel').hidden = false;
      $('#c-token').value = '';
      toast('This device is disconnected.');
    });
    if (saved) {
      cfg = saved;
      readContent().then(showDashboard).catch(() => {
        $('#connect-panel').hidden = false;
        toast('Please reconnect. Your token may have expired.');
      });
    } else {
      $('#connect-panel').hidden = false;
    }
  }
  boot();
})();

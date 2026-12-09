/* C.U.L.T.U.R.E. Kidz app (index.html): reads data/content.json and shows it.
   Check-in and registration are sent to Netlify Forms, so they are never written to this public repository. */
'use strict';
(() => {
  const { $, esc, safe, img, CLASSES, GROUPS, GROUP_HEADINGS, KORNER_SECTIONS, today, byDate, newest, fmtDate, fmtTime, youtubeId, linkLabel } = CK;
  let C = null;                 // content loaded from data/content.json
  const ci = { classKey: null, picked: new Set(), refs: null };

  /* ---------- small DOM helper ---------- */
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
  const put = (sel, nodes) => $(sel).replaceChildren(...[].concat(nodes));
  function toast(msg) {
    const t = h('div', { class: 'toast', role: 'status', text: msg });
    document.body.append(t);
    setTimeout(() => t.remove(), 3600);
  }

  /* ---------- content ---------- */
  async function loadContent() {
    const res = await fetch('data/content.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Could not load content');
    C = await res.json();
    ['slides', 'leaders', 'korner', 'tapin', 'word', 'announcements', 'events', 'messages', 'kids']
      .forEach(k => { C[k] = C[k] || []; });
  }

  /* ---------- nav & routing ---------- */
  const VIEWS = [
    ['home', 'Home'], ['culture', 'What is C.U.L.T.U.R.E.?'], ['village', 'Our Village'],
    ['checkin', 'Check In'], ['korner', 'Culture Korner'], ['challenges', 'Weekly Challenges'],
    ['announcements', 'Announcements'], ['events', 'Engagements'], ['messages', 'Messages'],
    ['connect', 'Let’s Get Social']
  ];
  function buildNav() {
    put('#nav', VIEWS.map(([id, label]) => h('a', { href: '#' + id, 'data-id': id, text: label })));
  }
  function route() {
    const id = (location.hash || '#home').slice(1);
    const valid = VIEWS.some(([v]) => v === id) ? id : 'home';
    document.querySelectorAll('section[data-view]').forEach(s => { s.hidden = s.dataset.view !== valid; });
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.id === valid));
    window.scrollTo(0, 0);
    if (valid === 'messages') {
      // show the newest message first when the thread opens
      requestAnimationFrame(() => { const t = $('#thread'); t.scrollTop = t.scrollHeight; });
    }
  }

  /* ---------- media helpers ---------- */
  function photo(src, alt, cls) {
    const p = img(src);
    return p ? h('img', { class: cls || 'thumb', src: p, alt: alt || '', loading: 'lazy' }) : null;
  }
  function videoEmbed(url, title) {
    const id = youtubeId(url);
    if (id) {
      return h('iframe', {
        class: 'video', src: 'https://www.youtube-nocookie.com/embed/' + id,
        title: title || 'YouTube video', allowfullscreen: true, loading: 'lazy',
        allow: 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
      });
    }
    return null;
  }
  function linkButton(url) {
    const u = safe(url);
    return u ? h('a', { class: 'btn blue', href: u, target: '_blank', rel: 'noopener', text: linkLabel(u) }) : null;
  }
  // One card for a photo, a video, or an announcement/event/message-style post.
  function mediaCard(d) {
    const when = fmtDate(d.date || d.created);
    return h('div', { class: 'card' },
      videoEmbed(d.link, d.title) || photo(d.image, d.title),
      h('h3', { text: d.title || '', style: 'font-size:22px' }),
      d.scripture ? h('p', { class: 'verse-plain', text: d.scripture }) : null,
      when ? h('p', { class: 'pill', text: when }) : null,
      (d.body || d.details) ? h('p', { text: d.body || d.details, class: 'pre' }) : null,
      videoEmbed(d.link, d.title) ? null : linkButton(d.link)
    );
  }
  function carousel(children, opts = {}) {
    const track = h('div', { class: 'carousel', tabindex: '0', role: 'region', 'aria-label': 'Slideshow' }, children);
    const step = dir => {
      const max = track.scrollWidth - track.clientWidth;
      if (dir > 0 && track.scrollLeft >= max - 4) track.scrollTo({ left: 0, behavior: 'smooth' });
      else if (dir < 0 && track.scrollLeft <= 4) track.scrollTo({ left: max, behavior: 'smooth' });
      else track.scrollBy({ left: dir * track.clientWidth * 0.9, behavior: 'smooth' });
    };
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
    if (opts.auto && children.length > 1) {
      let paused = false;
      const timer = setInterval(() => {
        if (!track.isConnected) { clearInterval(timer); return; }
        if (!paused) step(1);
      }, opts.interval || 4500);
      track.addEventListener('mouseenter', () => { paused = true; });
      track.addEventListener('mouseleave', () => { paused = false; });
      track.addEventListener('focusin', () => { paused = true; });
      track.addEventListener('focusout', () => { paused = false; });
      track.addEventListener('touchstart', () => { paused = true; setTimeout(() => { paused = false; }, 6000); }, { passive: true });
    }
    return h('div', {},
      track,
      h('div', { class: 'ctrl' },
        h('button', { class: 'btn ghost', type: 'button', text: '◀ Prev', onclick: () => step(-1) }),
        h('button', { class: 'btn', type: 'button', text: 'Next ▶', onclick: () => step(1) })
      )
    );
  }

  /* ---------- Home ---------- */
  function renderHome() {
    const s = C.site || {};
    $('#welcome-title').textContent = s.welcomeTitle || '';
    $('#welcome-text').textContent = s.welcome || '';
    $('#intro-text').textContent = s.intro || '';
    const slides = C.slides.filter(d => img(d.image));
    put('#slider-wrap', slides.length
      ? carousel(slides.map(d => h('figure', { class: 'slide' },
          h('img', { src: img(d.image), alt: d.caption || '' }),
          d.caption ? h('figcaption', { text: d.caption }) : null)), { auto: true, interval: 4500 })
      : h('p', { class: 'empty', text: 'Gallery photos added from the Dashboard will appear here.' }));
  }

  /* ---------- Village ---------- */
  function renderLeaders() {
    const out = [];
    for (const g of GROUPS) {
      const members = C.leaders.filter(d => (d.group || 'Leadership') === g);
      if (!members.length) continue;
      out.push(h('h2', { text: GROUP_HEADINGS[g] }));
      out.push(h('div', { class: 'grid' }, members.map(d =>
        h('div', { class: 'card leader' },
          photo(d.image, d.name, 'photo') || h('div', { class: 'ph', text: initials(d.name) }),
          h('h3', { text: d.name || '', style: 'font-size:22px' }),
          h('div', { class: 't', text: d.title || '' }))
      )));
    }
    put('#leaders', out);
  }
  function initials(name) {
    return String(name || '').replace(/[^A-Za-zÀ-ÿ\s]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  }

  /* ---------- Culture Korner ---------- */
  function renderKorner() {
    const out = [];
    for (const sec of KORNER_SECTIONS) {
      const items = newest(C.korner.filter(d => d.section === sec));
      if (!items.length) continue;
      out.push(h('h2', { text: sec }));
      if (sec === 'Youth Spotlight') out.push(carousel(items.map(mediaCard), { auto: true, interval: 5500 }));
      else if (sec === 'Youth Weekly Highlight') out.push(h('div', { class: 'stack' }, items.map(mediaCard)));
      else out.push(h('div', { class: 'grid' }, items.map(mediaCard)));
    }
    put('#korner-list', out.length ? out
      : h('p', { class: 'empty', text: 'Sunday photos, video clips and highlights will appear here after each service.' }));
  }

  /* ---------- Weekly Challenges: Tap In With Pastor B and Getting in the Word ---------- */
  function renderTapIn() {
    const items = newest(C.tapin);
    put('#tapin-list', items.length
      ? h('div', { class: 'stack' }, items.map(mediaCard))
      : h('p', { class: 'empty', text: 'Tap In With Pastor B will be posted here each week.' }));
  }
  function renderWord() {
    put('#word-list', C.word.length
      ? h('div', { class: 'grid' }, newest(C.word).map(mediaCard))
      : h('p', { class: 'empty', text: 'No messages posted yet. Check back soon.' }));
  }

  /* ---------- Announcements and Engagements ---------- */
  function renderAnnouncements() {
    const items = newest(C.announcements);
    put('#announcements-list', items.length
      ? h('div', { class: 'grid' }, items.map(mediaCard))
      : h('p', { class: 'empty', text: 'No announcements posted yet. Check back soon.' }));
  }
  function renderEvents() {
    const upcoming = byDate(C.events.filter(e => !e.date || e.date >= today()));
    put('#events-list', upcoming.length
      ? h('div', { class: 'grid' }, upcoming.map(mediaCard))
      : h('p', { class: 'empty', text: 'No upcoming engagements posted yet.' }));
  }

  /* ---------- Messages: a text-message style thread ---------- */
  function dayLabel(d) {
    const now = new Date();
    const yest = new Date(now); yest.setDate(now.getDate() - 1);
    if (d.toDateString() === now.toDateString()) return 'Today';
    if (d.toDateString() === yest.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }
  function renderMessages() {
    const msgs = [...C.messages]
      .sort((a, b) => String(a.created || '').localeCompare(String(b.created || '')))
      .slice(-200);
    if (!msgs.length) { put('#thread', h('p', { class: 'empty', text: 'No messages yet. Team updates will appear here.' })); return; }
    const out = [];
    let lastDay = '';
    for (const m of msgs) {
      const d = new Date(m.created || 0);
      const day = isNaN(d) ? '' : d.toDateString();
      if (day !== lastDay) {
        out.push(h('div', { class: 'daysep' }, h('span', { text: isNaN(d) ? '' : dayLabel(d) })));
        out.push(h('div', { class: 'msg-who', text: 'Culture Kidz Team' }));
        lastDay = day;
      }
      out.push(h('div', { class: 'msg' },
        h('div', { class: 'bubble' },
          photo(m.image, '', 'msg-img'),
          m.body ? h('p', { text: m.body }) : null),
        h('div', { class: 'msg-time', text: fmtTime(m.created) })
      ));
    }
    put('#thread', out);
  }

  /* ---------- Socials, address, map ---------- */
  function renderSocials(sel) {
    const soc = (C.site && C.site.social) || {};
    const names = { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' };
    put(sel, Object.keys(names).filter(k => safe(soc[k])).map(k =>
      h('a', { class: 'btn blue', href: safe(soc[k]), target: '_blank', rel: 'noopener', text: 'Follow on ' + names[k] })));
  }
  function renderContact() {
    const s = C.site || {};
    $('#address').textContent = s.address || '';
    const map = safe(s.mapUrl);
    if (map) $('#map-link').setAttribute('href', map); else $('#map-link').removeAttribute('href');
  }

  /* ---------- Netlify Forms submission ---------- */
  async function sendForm(name, fields) {
    const body = new URLSearchParams({ 'form-name': name, ...fields });
    const res = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
    if (!res.ok) throw new Error('Could not send. Please try again or see a greeter.');
  }

  /* ---------- Check In ---------- */
  function renderClassButtons() {
    put('#classbtns', Object.entries(CLASSES).map(([k, c]) =>
      h('button', {
        class: 'classbtn' + (ci.classKey === k ? ' on' : ''), type: 'button',
        'aria-pressed': ci.classKey === k ? 'true' : 'false',
        onclick: () => { ci.classKey = k; ci.picked = new Set(); renderClassButtons(); buildCheckinPanel(); }
      }, h('b', { text: c.label }), h('span', { text: c.sub }))
    ));
  }
  function buildCheckinPanel() {
    const panel = $('#checkin-panel');
    if (!ci.classKey) { panel.replaceChildren(h('p', { class: 'empty', text: 'Choose a class above to begin.' })); return; }
    const c = CLASSES[ci.classKey];
    const teacher = h('select', { name: 'teacher' }, c.teachers.map(t => h('option', { value: t, text: t })));
    const parentName = h('input', { name: 'parentName', placeholder: 'Parent or guardian name', autocomplete: 'name' });
    const parentPhone = h('input', { name: 'parentPhone', type: 'tel', placeholder: 'Cell phone', autocomplete: 'tel' });
    const consent = h('input', { type: 'checkbox', name: 'consent' });
    const kidList = h('div', { id: 'kidlist' });
    const aName = h('input', { placeholder: 'Child’s name' });
    const aAge = h('input', { type: 'number', min: '0', max: '21', placeholder: 'Age' });
    const aGrade = h('input', { placeholder: 'Grade' });
    const addBtn = h('button', { class: 'btn ghost', type: 'button', text: '+ Add child', onclick: () => {
      if (!consent.checked) { toast('Please check the permission box first'); return; }
      if (!aName.value.trim()) { toast('Please type the child’s name'); return; }
      const id = 'new-' + CK.uid();
      C.kids.push({ id, name: aName.value.trim(), age: aAge.value, grade: aGrade.value.trim(), classKey: ci.classKey, isNew: true });
      ci.picked.add(id);
      aName.value = ''; aAge.value = ''; aGrade.value = '';
      refreshKidList();
      toast('Child added and selected');
    } });
    const checkBtn = h('button', { class: 'btn', type: 'button', text: 'Check In', onclick: doCheckin });
    ci.refs = { teacher, parentName, parentPhone, consent };
    panel.replaceChildren(h('div', { class: 'card' },
      h('h3', { text: c.label }),
      h('label', { text: 'Teacher' }), teacher,
      h('div', { class: 'row' },
        h('div', {}, h('label', { text: c.parentRequired ? 'Parent / guardian name (required)' : 'Parent / guardian name' }), parentName),
        h('div', {}, h('label', { text: c.parentRequired ? 'Cell phone (required)' : 'Cell phone' }), parentPhone)),
      h('h3', { text: 'Select your child(ren)', style: 'margin-top:18px' }),
      kidList,
      h('details', {},
        h('summary', { text: 'Child not listed? Add them' }),
        h('label', { text: 'Child’s name' }), aName,
        h('div', { class: 'row' },
          h('div', {}, h('label', { text: 'Age' }), aAge),
          h('div', {}, h('label', { text: 'Grade' }), aGrade)),
        addBtn),
      h('label', { class: 'check' }, consent,
        h('span', { text: 'I give you all permission to work with my child(ren) during this visit.' })),
      h('div', { style: 'margin-top:12px' }, checkBtn)
    ));
    refreshKidList();
  }
  function refreshKidList() {
    const box = $('#kidlist');
    if (!box || !ci.classKey || !C) return;
    const kids = C.kids.filter(k => k.classKey === ci.classKey).sort((a, b) => String(a.name).localeCompare(String(b.name)));
    box.replaceChildren(...(kids.length ? kids.map(k => {
      const cb = h('input', { type: 'checkbox', value: k.id });
      cb.checked = ci.picked.has(k.id);
      cb.addEventListener('change', () => { if (cb.checked) ci.picked.add(k.id); else ci.picked.delete(k.id); });
      const detail = [k.age && ('age ' + k.age), k.grade && ('grade ' + k.grade)].filter(Boolean).join(', ');
      return h('label', { class: 'kid' }, cb, h('span', { text: k.name + (detail ? ' · ' + detail : '') }));
    }) : [h('p', { class: 'empty', text: 'No children listed for this class yet. Use “Child not listed?” below.' })]));
  }
  async function doCheckin() {
    if (!ci.classKey) return;
    const c = CLASSES[ci.classKey];
    const r = ci.refs;
    if (!r.consent.checked) { toast('Please check the permission box to continue'); return; }
    if (c.parentRequired && (!r.parentName.value.trim() || !r.parentPhone.value.trim())) {
      toast('The Nursery needs the parent/guardian name and cell phone'); return;
    }
    const kids = [...ci.picked].map(id => C.kids.find(k => k.id === id)).filter(k => k && k.classKey === ci.classKey);
    if (!kids.length) { toast('Select or add at least one child'); return; }
    const describe = k => {
      const parts = [k.age && ('age ' + k.age), k.grade && ('grade ' + k.grade)].filter(Boolean);
      return k.name + (parts.length ? ' (' + parts.join(', ') + ')' : '');
    };
    try {
      await sendForm('checkin', {
        date: today(),
        time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
        classLabel: c.label,
        teacher: r.teacher.value,
        parentName: r.parentName.value.trim(),
        parentPhone: r.parentPhone.value.trim(),
        children: kids.filter(k => !k.isNew).map(describe).join('; '),
        newChildren: kids.filter(k => k.isNew).map(describe).join('; '),
        consent: 'yes'
      });
      toast('Checked in: ' + kids.map(k => k.name).join(', '));
      ci.picked = new Set();
      C.kids = C.kids.filter(k => !k.isNew);
      r.consent.checked = false;
      refreshKidList();
    } catch (err) { toast(err.message); }
  }

  /* ---------- Let’s Get Social: visitor details, prayer and visit requests ---------- */
  function renderRegistration() {
    const f = {
      name: h('input', { placeholder: 'Full name', autocomplete: 'name' }),
      cell: h('input', { type: 'tel', placeholder: 'Cell phone', autocomplete: 'tel' }),
      email: h('input', { type: 'email', placeholder: 'Email address', autocomplete: 'email' }),
      facebook: h('input', { placeholder: 'Facebook name or link' }),
      instagram: h('input', { placeholder: 'Instagram handle' }),
      tiktok: h('input', { placeholder: 'TikTok handle' }),
      address: h('input', { placeholder: 'Home address', autocomplete: 'street-address' }),
      kids: h('input', { placeholder: 'Children’s names and ages (optional)' }),
      prayer: h('textarea', { rows: 3, placeholder: 'How can we pray for you or your family? (optional)' }),
      visit: h('input', { type: 'checkbox' })
    };
    const form = h('form', { onsubmit: async e => {
      e.preventDefault();
      if (!f.name.value.trim() || !f.cell.value.trim()) { toast('Name and cell phone are required'); return; }
      const social = [
        f.facebook.value.trim() && ('Facebook: ' + f.facebook.value.trim()),
        f.instagram.value.trim() && ('Instagram: ' + f.instagram.value.trim()),
        f.tiktok.value.trim() && ('TikTok: ' + f.tiktok.value.trim())
      ].filter(Boolean).join('; ');
      try {
        await sendForm('registration', {
          name: f.name.value.trim(), cell: f.cell.value.trim(), email: f.email.value.trim(),
          social, address: f.address.value.trim(), children: f.kids.value.trim(),
          prayer: f.prayer.value.trim(), visit: f.visit.checked ? 'yes' : 'no'
        });
        form.reset();
        toast('Thank you! We’re glad you reached out.');
      } catch (err) { toast(err.message); }
    } },
      h('h3', { text: 'Tell Us About You' }),
      h('label', { text: 'Name' }), f.name,
      h('label', { text: 'Cell phone' }), f.cell,
      h('label', { text: 'Email address' }), f.email,
      h('label', { text: 'Social media accounts' }),
      h('div', { class: 'row' }, f.facebook, f.instagram),
      f.tiktok,
      h('label', { text: 'Home address' }), f.address,
      h('label', { text: 'Children' }), f.kids,
      h('h3', { text: 'Prayer & Visits', style: 'margin-top:18px' }),
      h('label', { text: 'Prayer request' }), f.prayer,
      h('label', { class: 'check' }, f.visit,
        h('span', { text: 'I would like a visit from the church.' })),
      h('button', { class: 'btn', type: 'submit', text: 'Send' })
    );
    put('#reg-card', form);
  }

  /* ---------- theme song player ---------- */
  function setupPlayer() {
    const audio = $('#theme'), btn = $('#pbtn'), stop = $('#pstop'), seek = $('#pseek'), time = $('#ptime'), mute = $('#pmute');
    let userPaused = false, blocked = false;
    const fmt = s => (isFinite(s) && s > 0) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00';
    const update = () => {
      const dur = audio.duration;
      seek.value = dur ? (audio.currentTime / dur) * 100 : 0;
      time.textContent = (blocked && audio.paused ? 'Tap anywhere to start · ' : '') + fmt(audio.currentTime) + ' / ' + fmt(dur);
    };
    const armTapToStart = () => {
      const go = () => {
        document.removeEventListener('pointerdown', go);
        document.removeEventListener('keydown', go);
        if (!userPaused) play();
      };
      document.addEventListener('pointerdown', go);
      document.addEventListener('keydown', go);
    };
    const play = () => {
      userPaused = false;
      audio.play().then(() => { blocked = false; }).catch(() => { blocked = true; update(); armTapToStart(); });
    };
    btn.addEventListener('click', () => { if (audio.paused) play(); else { userPaused = true; audio.pause(); } });
    stop.addEventListener('click', () => { userPaused = true; audio.pause(); audio.currentTime = 0; update(); });
    audio.addEventListener('play', () => { blocked = false; btn.textContent = '❚❚'; btn.setAttribute('aria-label', 'Pause theme song'); update(); });
    audio.addEventListener('pause', () => { btn.textContent = '▶'; btn.setAttribute('aria-label', 'Play theme song'); update(); });
    audio.addEventListener('loadedmetadata', update);
    audio.addEventListener('timeupdate', update);
    seek.addEventListener('input', () => { if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration; });
    mute.addEventListener('click', () => {
      audio.muted = !audio.muted;
      mute.textContent = audio.muted ? '🔇' : '🔊';
      mute.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute');
    });
    play();
  }

  /* ---------- boot ---------- */
  async function boot() {
    buildNav();
    window.addEventListener('hashchange', route);
    route();
    setupPlayer();
    renderClassButtons();
    try {
      await loadContent();
    } catch (err) {
      $('#banner').textContent = 'The app could not load its content. Please refresh the page.';
      $('#banner').hidden = false;
      return;
    }
    renderHome();
    renderLeaders();
    renderKorner();
    renderTapIn();
    renderWord();
    renderAnnouncements();
    renderEvents();
    renderMessages();
    renderContact();
    renderSocials('#socials-connect');
    renderSocials('#socials-footer');
    renderRegistration();
    refreshKidList();
  }
  boot();
})();

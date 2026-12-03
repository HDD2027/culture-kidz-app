/* Culture Kidz Youth Ministry: shared helpers and content shape.
   Used by index.html (the app) and admin.html (the dashboard). */
'use strict';
const CK = (() => {
  const $ = s => document.querySelector(s);

  // Escape any text before it goes into HTML.
  const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Only allow https links (social pages, YouTube, etc.).
  const safe = u => /^https:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';

  // Images are stored as paths inside this repository (images/...) or as https links.
  const img = p => {
    p = String(p || '').trim();
    if (/^images\/[\w\-./]+$/.test(p) && !p.includes('..')) return p;
    return safe(p);
  };

  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const pd = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const fd = (s, o) => { const d = pd(s); return d ? d.toLocaleDateString(undefined, o || { weekday: 'short', month: 'short', day: 'numeric' }) : ''; };
  const byDate = (a, dir) => [...(a || [])].sort((x, y) => (dir || 1) * String(x.date || '').localeCompare(String(y.date || '')));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // Pull the video id out of any normal YouTube link.
  const ytId = u => {
    const m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(String(u || ''));
    return m ? m[1] : '';
  };

  let tt;
  const toast = m => { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3000); };

  // Shape of everything the dashboard can edit. Field: [key, label, type, options]
  const SCHEMA = {
    posts: { label: 'Weekly & daily posts', one: 'post', f: [['kind', 'Type', 'select', ['Weekly', 'Daily']], ['title', 'Title'], ['date', 'Date', 'date'], ['body', 'Message', 'textarea'], ['img', 'Photo (optional)', 'image']], name: x => (x.kind || '') + ' · ' + (x.title || '') },
    events: { label: 'Events', one: 'event', f: [['title', 'Event name'], ['date', 'Date', 'date'], ['time', 'Time'], ['place', 'Location'], ['details', 'Details', 'textarea']], name: x => fd(x.date) + ' · ' + (x.title || '') },
    spotlight: { label: 'Youth spotlight', one: 'spotlight', f: [['name', 'Name'], ['title', 'What we’re celebrating'], ['body', 'Their story', 'textarea'], ['img', 'Photo', 'image']], name: x => x.name || '' },
    gallery: { label: 'Gallery & slideshow', one: 'photo', f: [['img', 'Photo', 'image'], ['caption', 'Caption'], ['date', 'Date', 'date']], name: x => x.caption || 'Photo' },
    videos: { label: 'YouTube videos', one: 'video', f: [['title', 'Video title'], ['url', 'YouTube link (https://…)'], ['date', 'Date', 'date']], name: x => x.title || '' },
    site: { label: 'Ministry info & links', one: 'info', f: [['name', 'Ministry name'], ['welcome', 'Home welcome', 'textarea'], ['about', 'About us', 'textarea'], ['mission', 'Mission', 'textarea'], ['schedule', 'When we meet', 'textarea'], ['address', 'Address', 'textarea'], ['email', 'Email'], ['phone', 'Phone'], ['facebook', 'Facebook page link'], ['instagram', 'Instagram link'], ['tiktok', 'TikTok link'], ['youtube', 'YouTube channel link'], ['logo', 'Logo (optional: replaces the built-in logo)', 'image']] }
  };

  const EMPTY = { site: {}, posts: [], events: [], spotlight: [], gallery: [], videos: [] };
  const normalize = d => {
    const out = JSON.parse(JSON.stringify(EMPTY));
    if (d && typeof d === 'object') {
      if (d.site && typeof d.site === 'object') out.site = d.site;
      for (const k of ['posts', 'events', 'spotlight', 'gallery', 'videos']) if (Array.isArray(d[k])) out[k] = d[k].filter(x => x && typeof x === 'object');
    }
    return out;
  };

  return { $, e, safe, img, today, pd, fd, byDate, uid, ytId, toast, SCHEMA, normalize };
})();

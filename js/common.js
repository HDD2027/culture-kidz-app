/* C.U.L.T.U.R.E. Kidz Youth Ministry: shared helpers and settings.
   Used by index.html (the app) and admin.html (the Dashboard). */
'use strict';
const CK = (() => {
  const $ = s => document.querySelector(s);

  // Escape text before it goes into HTML.
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Only https links are allowed.
  const safe = u => /^https:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';

  // Photos are stored as paths inside this repository (images/uploads/...).
  const img = p => {
    p = String(p || '').trim();
    return /^images\/uploads\/[\w\-.]+$/.test(p) ? p : '';
  };

  const CLASSES = {
    nursery:     { label: 'The Nursery',       sub: 'Parent info & consent required', teachers: ['Nursery team on duty'], parentRequired: true },
    kingdom:     { label: 'Kingdom Builders',  sub: 'Sister Shamita Harris · Ages 4–7', teachers: ['Sister Shamita Harris'] },
    ambassadors: { label: 'Young Ambassadors', sub: 'Sister Diane Taylor · Ages 8–12', teachers: ['Sister Diane Taylor'] },
    nextgen:     { label: 'NextGen',           sub: 'Deacon Harris & Brother Floyd Jones · Ages 13–21', teachers: ['Deacon TraMarcus Harris', 'Brother Floyd Jones'] }
  };
  const GROUPS = ['Leadership', 'Learning & Development', 'Fine Arts'];
  const GROUP_HEADINGS = {
    'Leadership': 'Meet the Leaders of Culture',
    'Learning & Development': 'Our Learning & Development Leadership Team',
    'Fine Arts': 'Our Fine Arts Ministry'
  };
  const KORNER_SECTIONS = ['Previous Services', 'Worship Highlights', 'Birthday of the Month', 'Youth Spotlight'];

  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const byDate = (a, dir) => [...(a || [])].sort((x, y) => (dir || 1) * String(x.date || '9999').localeCompare(String(y.date || '9999')));
  const newest = a => [...(a || [])].sort((x, y) => String(y.created || '').localeCompare(String(x.created || '')));

  // Turn any YouTube link into an embeddable video id (or '').
  const youtubeId = url => {
    const m = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(String(url || ''));
    return m ? m[1] : '';
  };

  const linkLabel = url => {
    const u = safe(url);
    if (!u) return '';
    const host = new URL(u).hostname;
    if (/youtube|youtu\.be/.test(host)) return 'Watch on YouTube';
    if (/facebook|fb\./.test(host)) return 'Watch on Facebook';
    if (/instagram/.test(host)) return 'Watch on Instagram';
    if (/tiktok/.test(host)) return 'Watch on TikTok';
    return 'Open link';
  };

  return { $, esc, safe, img, CLASSES, GROUPS, GROUP_HEADINGS, KORNER_SECTIONS, today, uid, byDate, newest, youtubeId, linkLabel };
})();

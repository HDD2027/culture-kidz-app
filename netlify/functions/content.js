// GET: returns the latest data/content.json and its version (sha) for the Dashboard.
const { signedInUser, json, ghContents } = require('../lib/gh.js');

exports.handler = async (event, context) => {
  if (!signedInUser(context)) return json(401, { error: 'Please sign in to the Dashboard.' });
  if (event.httpMethod !== 'GET') return json(405, { error: 'Use GET.' });
  const r = await ghContents('data/content.json', 'GET');
  if (!r.ok) return json(r.status, { error: r.data.message || 'Could not read the content file.' });
  const text = Buffer.from(String(r.data.content || '').replace(/\n/g, ''), 'base64').toString('utf8');
  return json(200, { sha: r.data.sha, content: JSON.parse(text) });
};

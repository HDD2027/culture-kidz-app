// POST: saves one photo (already shrunk in the browser) to images/uploads/.
const { signedInUser, json, ghContents } = require('../lib/gh.js');

exports.handler = async (event, context) => {
  if (!signedInUser(context)) return json(401, { error: 'Please sign in to the Dashboard.' });
  if (event.httpMethod !== 'POST') return json(405, { error: 'Use POST.' });
  if (!process.env.GITHUB_TOKEN) return json(500, { error: 'The site is missing its GitHub setting (GITHUB_TOKEN).' });

  let body;
  try { body = JSON.parse(event.body || '{}'); } catch (e) { return json(400, { error: 'Bad request.' }); }
  const { path, base64 } = body;
  if (!/^images\/uploads\/[a-z0-9-]+\.jpg$/.test(String(path || ''))) return json(400, { error: 'Invalid file name.' });
  if (!base64 || base64.length > 2500000) return json(400, { error: 'That photo is too large. Please try a smaller photo.' });

  const r = await ghContents(path, 'PUT', { message: 'Add photo', content: base64 });
  if (!r.ok) return json(r.status, { error: r.data.message || 'Could not upload the photo.' });
  return json(200, { path });
};

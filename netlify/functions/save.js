// POST: saves data/content.json. The Dashboard sends the whole content object and the sha it read.
const { signedInUser, json, ghContents } = require('../lib/gh.js');

const LISTS = ['slides', 'leaders', 'korner', 'tapin', 'word', 'announcements', 'events', 'messages', 'kids'];

exports.handler = async (event, context) => {
  if (!signedInUser(context)) return json(401, { error: 'Please sign in to the Dashboard.' });
  if (event.httpMethod !== 'POST') return json(405, { error: 'Use POST.' });
  if (!process.env.GITHUB_TOKEN) return json(500, { error: 'The site is missing its GitHub setting (GITHUB_TOKEN).' });

  let body;
  try { body = JSON.parse(event.body || '{}'); } catch (e) { return json(400, { error: 'Bad request.' }); }
  const { content, sha, message } = body;
  if (!content || typeof content !== 'object' || !content.site || LISTS.some(k => !Array.isArray(content[k]))) {
    return json(400, { error: 'The content is incomplete. Please reload the Dashboard and try again.' });
  }
  const text = JSON.stringify(content, null, 2) + '\n';
  if (text.length > 1000000) return json(400, { error: 'The content is too large to save.' });

  const r = await ghContents('data/content.json', 'PUT', {
    message: String(message || 'Update content').slice(0, 120),
    content: Buffer.from(text, 'utf8').toString('base64'),
    sha
  });
  if (r.status === 409) return json(409, { error: 'Someone else saved first. Please try again.' });
  if (!r.ok) return json(r.status, { error: r.data.message || 'Could not save.' });
  return json(200, { sha: r.data.content && r.data.content.sha });
};

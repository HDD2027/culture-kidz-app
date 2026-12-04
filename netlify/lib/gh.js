// Shared helpers for the Dashboard functions.
// The GitHub token lives only in Netlify's environment settings (GITHUB_TOKEN), never in the browser.
const OWNER = process.env.GITHUB_OWNER || 'HDD2027';
const REPO = process.env.GITHUB_REPO || 'culture-kidz-app';
const BRANCH = process.env.GITHUB_BRANCH || 'main';

// Only signed-in Netlify Identity users reach these functions. Netlify checks the sign-in token for us
// and places the user in context.clientContext.user.
function signedInUser(context) {
  return (context && context.clientContext && context.clientContext.user) || null;
}

function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify(body)
  };
}

async function ghContents(path, method, body) {
  const url = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}`;
  const res = await fetch(method === 'GET' ? url + '?ref=' + encodeURIComponent(BRANCH) : url, {
    method,
    headers: {
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Authorization': 'Bearer ' + process.env.GITHUB_TOKEN,
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify({ ...body, branch: BRANCH }) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

module.exports = { OWNER, REPO, BRANCH, signedInUser, json, ghContents };

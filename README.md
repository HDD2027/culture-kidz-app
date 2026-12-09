# C.U.L.T.U.R.E. Kidz Youth Ministry App

The app for members, parents and visitors of Culture Kidz Youth Ministry at Logos & Life Community Church.

- **Home:** welcome message, slideshow gallery (plays on its own and loops), and the theme song player.
- **What is C.U.L.T.U.R.E.?**, **Our Village** (leaders), **Check In**, **Culture Korner** (weekly Sunday photos and video clips, Youth Weekly highlight), **Weekly Challenges** (Tap In With Pastor B and Getting in the Word), **Announcements**, **Engagements**, **Messages** (a text-thread style feed from the team), and **Let’s Get Social**.
- **Check In:** parents choose a class, select their child(ren), or add a child who isn't listed yet.
- **Let’s Get Social:** visitor details, social media accounts, prayer requests and visit requests (sent to Netlify Forms), plus the church address with a map link.
- **Team Dashboard** (`admin.html`): the youth team edits all content here. Changes are saved to this repository.

The app is hosted on **Netlify**, which publishes this repository. Check-in and registration submissions go to **Netlify Forms**, so they are not stored in the repository.

---

## Files

| File / folder | What it is |
|---|---|
| `index.html` | The app people visit |
| `admin.html` | The Team Dashboard (linked from the footer as "Team login") |
| `data/content.json` | All content: welcome text, leaders, slides, Culture Korner, messages, events and children's check-in list. The Dashboard edits this file. |
| `images/` | Logo, background, app icons. Photos uploaded from the Dashboard go to `images/uploads/`. |
| `media/theme.mp3` | Theme song |
| `css/style.css` | Colors and style (black, royal blue, yellow) |
| `js/common.js`, `js/app.js`, `js/admin.js` | Shared helpers, the app, and the Dashboard |
| `sw.js`, `manifest.webmanifest` | Make the app installable and let it open offline |
| `netlify.toml` | Netlify settings (no build step; serves the files as they are) |
| `netlify/functions/` | Server functions that save content and photos to GitHub for signed-in team members |

---

## 1. Connect Netlify (one time)

1. In Netlify, choose **Add new site** → **Import an existing project** → **GitHub** → `culture-kidz-app`.
2. Leave the build command empty and keep the publish directory as `.` (the settings in `netlify.toml` do this).
3. Deploy. Every change pushed to `main` publishes automatically, usually within a minute or two.

Keep all files at the **top level** of the repository, not inside an extra folder.

## 2. Set up the Dashboard sign-in (Netlify Identity, one time)

Team members sign in with a Netlify account. The GitHub token is kept on Netlify's server and is never in the browser.

1. In Netlify, open your site → **Identity** → **Enable Identity**.
2. Under **Registration preferences**, choose **Invite only**.
3. Under **Identity** → **Invite users**, invite each team member by email. They open the invitation email, choose a password, and then sign in at `https://YOUR-SITE.netlify.app/admin.html`.
4. In Netlify, open **Project configuration** → **Environment variables** and add:
   - `GITHUB_TOKEN` = a GitHub fine-grained token with **Contents: Read and write** for this repository only. Create it on GitHub under **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens**, and mark it as a secret.
   - Optional: `GITHUB_OWNER`, `GITHUB_REPO` and `GITHUB_BRANCH` if they differ from `HDD2027`, `culture-kidz-app` and `main`.
5. Trigger a new deploy (**Deploys** → **Trigger deploy**) so the functions pick up the setting.

To remove someone's access, delete them under **Identity** in Netlify. To change the GitHub token, update `GITHUB_TOKEN` in Netlify and deploy again.

## 3. Using the Dashboard

- **Ministry info:** welcome text, intro, address, map link, and social links.
- **Home Slides:** photos for the home slideshow.
- **Leaders:** names, titles, groups and photos.
- **Culture Korner, Tap In With Pastor B, Getting in the Word, Announcements, Engagements, Messages:** add, edit or delete. Use a YouTube (or Facebook, Instagram, TikTok) link for videos.
- **Many at once:** Culture Korner accepts several Sunday photos in one upload and several video links (one per line). Getting in the Word accepts several graphics in one upload. Video files themselves are too large for this site, so upload clips to YouTube as Unlisted and paste the links.
- **Children:** the list parents pick from at check-in. Each child can be edited or removed.
- **Check-ins:** a guide to viewing and exporting check-ins and registrations in Netlify.

Photos are shrunk automatically before upload.

## 4. Check-in and registration (Netlify Forms)

Check-ins and registrations are sent to **Netlify Forms** as they happen. To view them, open your site in Netlify, go to **Forms**, and open `checkin` or `registration`. You can export them from there. Children added at check-in appear as "new children" on the check-in form, so add them to the Children list when you're ready.

Netlify limits the number of form submissions on each plan, so check your plan's current limits.

## 5. Changing the look or files

- Colors are at the top of `css/style.css`.
- After you change any file in `css/`, `js/`, or `images/`, change `VERSION` in `sw.js` (for example `ck-v3` to `ck-v4`) so installed copies update.
- The Dashboard's server functions are in `netlify/functions/` (saving content and photos). Their shared helper is in `netlify/lib/gh.js`.

## Privacy

- **Everything in this repository is public**, including `data/content.json`, the children's list, and uploaded photos.
- Use **first names and last initials** for children in the Children list, and never add schools, addresses or home locations for them.
- Post photos of young people only with permission from their parents or guardians.
- Check-in and registration submissions are stored in Netlify Forms, not in this repository.

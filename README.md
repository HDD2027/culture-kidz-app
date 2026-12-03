# Culture Kidz Youth Ministry App

The Culture Kidz app for members, parents and visitors. It has six tabs: Home, About Us, Check Us Out, Our Gallery, Upcoming Events and Let's Connect. There is also a **Dashboard** where the youth team posts and updates content.

It runs free on **GitHub Pages**. People can install it like an app on Android, iPhone, iPad and Mac.

---

## What's in this folder

| File / folder | What it is |
|---|---|
| `index.html` | The app people visit |
| `admin.html` | The Dashboard for your team (not linked in the menu; there is a small "Team login" link in the footer) |
| `data/content.json` | All posts, events, spotlights, gallery photos, videos and ministry info. The Dashboard edits this file for you. |
| `images/` | Logo, flyer art, app icons. Photos uploaded from the Dashboard go in `images/uploads/`. |
| `css/style.css` | Colors, fonts and the graffiti/paint-drip style |
| `js/` | The app (`app.js`), the Dashboard (`admin.js`) and shared helpers (`common.js`) |
| `manifest.webmanifest`, `sw.js` | Make the app installable and let it open offline |

---

## 1. Put it on GitHub (about 10 minutes, no coding)

1. Sign in at **github.com**, or create a free account.
2. Click **+** (top right) → **New repository**.
   - Name: `culture-kidz-app`
   - Choose **Public**. GitHub Pages is free for public repositories. Your app's content is public anyway.
   - Click **Create repository**.
3. On the new repository page, click **uploading an existing file**.
4. Unzip this folder on your computer. Open the `culture-kidz-app` folder, select **everything inside it**, and drag it into the browser window. Include the `.nojekyll` file; on a Mac, press `Cmd + Shift + .` to show hidden files.
5. Click **Commit changes**.

## 2. Turn on GitHub Pages

1. In the repository, go to **Settings** → **Pages**.
2. Under **Build and deployment**, set **Source** to *Deploy from a branch*. Set **Branch** to `main`, folder `/ (root)`, then click **Save**.
3. After a minute or two, the page shows your link, for example:
   `https://YOUR-USERNAME.github.io/culture-kidz-app/`

That link is your app. Share it, put it on flyers, or turn it into a QR code.

> **Optional:** to use your own web address (like `app.culturekidz.org`), go to **Settings** → **Pages** → **Custom domain** and follow GitHub's steps.

### Hosting on Netlify instead

This repository is connected to Netlify, which also works great: **https://culture-kidz-app.netlify.app**

- `netlify.toml` tells Netlify there is no build step and to serve the files as they are.
- Every time the Dashboard saves a post or photo to GitHub, Netlify republishes the app automatically, usually within a minute.
- Keep the app files (`index.html`, `admin.html`, `css/`, `js/` and the rest) at the **top level** of the repository. Don't upload the zip file, and don't put the files inside an extra folder, or Netlify shows "Page not found".

## 3. Set up the Dashboard (one time per phone or computer)

The Dashboard saves your changes to GitHub. To do that, it needs a **personal access token**, which works like a password limited to this one repository.

1. On GitHub, click your profile photo → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Fill in:
   - **Token name:** `Culture Kidz dashboard`
   - **Expiration:** your choice. 1 year is fine; make a new token when it expires.
   - **Repository access:** *Only select repositories* → `culture-kidz-app`
   - **Permissions** → **Repository permissions** → **Contents:** *Read and write*
3. Click **Generate token** and copy it. It starts with `github_pat_`.
4. Open `https://YOUR-USERNAME.github.io/culture-kidz-app/admin.html`.
5. Under **GitHub connection**, enter your username, `culture-kidz-app`, branch `main`, and paste the token. Click **Connect**.

**Keep the token private.** It is saved only in that browser on that device. Never paste it into a post or into any file in the repository. If you lose a phone, delete the token on GitHub (same Settings page) and make a new one. Each team member can have their own token.

## 4. Posting content

In the Dashboard, pick a section and fill in the form:

- **Weekly & daily posts:** the newest *Weekly* post shows as "This week". *Daily* posts show under it on the Check Us Out tab.
- **Events:** only upcoming events show. Past ones hide automatically.
- **Youth spotlight:** celebrate a young person, with a photo.
- **Gallery & slideshow:** photos show in Our Gallery. The 12 newest also play in the **Home page slideshow**.
- **YouTube videos:** paste any YouTube link. The video plays right inside the app.
- **Ministry info & links:** welcome text, About Us, mission, meeting times, address, email, phone, and your **Facebook, Instagram, TikTok and YouTube** links.

Click **Post it** or **Save**. GitHub republishes the app, and your change is live in **about 1–2 minutes**. Photos are automatically shrunk before uploading, so phone pictures are fine.

**No token handy?** You can still make changes. Use **Download content.json**, then on GitHub open the `data` folder → **Add file** → **Upload files** and upload it to replace the old one.

## 5. Installing the app

- **Android (Chrome):** open the link and tap **Install** on the banner. You can also use the ⋮ menu → **Install app** or **Add to Home screen**.
- **iPhone / iPad (Safari):** tap **Share** → **Add to Home Screen**.
- **Mac:** in Safari, choose **File** → **Add to Dock**. In Chrome, click the install icon in the address bar.

## Changing the look

- Colors are at the top of `css/style.css`: `--blue` (royal blue), `--yel` (yellow), and black backgrounds.
- To replace the logo or flyer art, upload new files with the same names into `images/`: `logo.webp`, `flyer.webp`, `border.webp`, `mark.webp`. You can also upload a logo from Dashboard → Ministry info & links.
- After you change any file in `css/`, `js/` or `images/`, open `sw.js` and change `ck-v1` to `ck-v2` (and so on). Installed apps then pick up the new files.

## Good to know

- **Privacy:** everything in this repository is public, including `content.json` and uploaded photos. Only post photos of youth when you have their parents' or guardians' permission, and avoid last names, schools or home locations.
- The starter content (welcome text, meeting times, sample posts and events) is placeholder text. Replace it from the Dashboard.
- Anyone can open `admin.html`, but nobody can change anything without a valid token.

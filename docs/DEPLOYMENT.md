# Deployment Guide (GitHub and Vercel)

## Requirements
* **Node.js 20.19 or newer** (22 recommended; `.nvmrc` says 22). Check with `node -v`.
* npm (comes with Node).

## Run it locally
```bash
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run dev               # http://localhost:3000
npm run build && npm run preview     # production build, served locally
npm run test:logic        # runs the automated logic tests (Node only, no install needed)
```

## Put it on GitHub
```bash
git init
git add .
git commit -m "PALDO frontend 1.2.0"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```
* `.gitignore` already excludes `node_modules`, `.nuxt`, `.output`, `.env` and `.vercel`.
* Commit **`package-lock.json`** (created by `npm install`) so Vercel installs the same versions you tested.
* Never commit a `.env` file with real values. `.env.example` is safe.

## Deploy on Vercel
1. Vercel → **Add New → Project** → import the GitHub repo.
2. Framework preset: **Nuxt** (detected automatically). Build command and output directory: leave the defaults.
3. **Environment Variables** (add before the first deploy):
   * `NUXT_PUBLIC_USE_MOCKS` = `true` (sample data) or `false` (real backend)
   * `NUXT_PUBLIC_API_BASE_URL` = your API URL (only when mocks are `false`)
4. Click **Deploy**.
5. **Changing a variable later requires a redeploy** (the values are baked in at build time).
6. Node version: Vercel → Settings → General → Node.js Version → 22.x (or 20.19+).

### After the first deploy, check
- [ ] The splash plays, then the login page appears.
- [ ] Log in, open `/bills`, **refresh the page**: you stay signed in and land on Bills (no 404).
- [ ] Open a deep link while logged out (for example `/transfer`): you are sent to login, and after login you land on Transfer.
- [ ] Theme toggle works and survives a refresh. Fonts load (Google Fonts must not be blocked).
- [ ] Browser console shows no red errors.

### Optional
* **Keep the demo out of search engines:** add `{ name: "robots", content: "noindex, nofollow" }` to `app.head.meta` in `nuxt.config.js`.
* A custom domain is set in Vercel → Settings → Domains.
* `/design` is a component reference page; delete `app/pages/design.vue` if you don't want it public.

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| `npm install` ends with *"An Application Control policy has blocked this file"* / *"Cannot find native binding"* | **Windows is blocking a native build tool** (Smart App Control, or a school/work policy). Deleting `node_modules` will not help. Options: (1) Windows Security → App & browser control → Smart App Control (turning it off is permanent until Windows is reset); (2) ask your IT admin to allow it; (3) develop in **GitHub Codespaces** or **WSL2** instead. `npm run test:logic` still works because it needs only Node. |
| `npm error ... optional dependencies` (npm bug 4828) | Delete `node_modules` **and** `package-lock.json`, then `npm install` again. |
| `nuxt prepare` fails during install | Check `node -v` is 20.19+; then rerun `npm install`. |
| Port 3000 is busy | `npm run dev -- --port 3001` |
| Page stays on the splash / blank | Open DevTools → Console and read the first red error. Private/incognito windows with storage blocked are handled, but extensions can interfere. |
| Everything resets on refresh | Mock data lives in browser storage. A private window or "clear site data" wipes it. |
| Build fails on Vercel | Open the failed deployment's *Build Logs*. Most often: Node version too old, or the lockfile is missing. |
| API calls fail with a CORS error | The backend must allow your frontend origin and the `Authorization` and `Idempotency-Key` headers (contract section 2). |
| API calls blocked as "mixed content" | The site is `https` but `NUXT_PUBLIC_API_BASE_URL` is `http`. Use an `https` API URL. |
| Wrong data after switching to the real API | Confirm `NUXT_PUBLIC_USE_MOCKS=false` **and redeployed**. |

## What has and hasn't been verified
Verified by automated tests: the data layer, the API format and the contract document, validation helpers, receipts, translations (see `docs/QA_REPORT.md`). **Not yet verified:** the actual `npm install` / `nuxt build` / browser rendering. The development environment used to write the project has no network access, so please run the checklist in `docs/QA_REPORT.md` on your first build.

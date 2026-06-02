# Deploy → wealthpartner.smallcase.com

This is a **static** site (no build step — React/Tailwind/Babel load from CDNs and JSX is
transpiled in the browser). Hosting = upload these files to any static host, then point the
subdomain at it with one DNS record.

> Note: `noindex` is set (meta tag + `X-Robots-Tag` header) so it won't show in search.
> It is otherwise **public** — anyone with the URL can view it. It also embeds an internal
> PRD, so don't circulate the link beyond who needs it.

---

## Step 1 — get it live on a host (pick one)

### Netlify (fastest)
- **Drag-drop:** go to <https://app.netlify.com/drop> and drag the **`partner-platform-prototype/`** folder in. Done — you get a `https://<random>.netlify.app` URL. (Uses `netlify.toml` / `_headers` automatically.)
- **Git:** push this repo (see Step 3), "Add new site → Import", **Build command:** *(empty)*, **Publish directory:** `.`

### Vercel
- "Add New → Project" → import the repo → **Framework Preset: Other** → **Output Directory:** `.` → Deploy. (Uses `vercel.json`.)

### Cloudflare Pages
- "Create application → Pages → Connect to Git" → **Build command:** *(empty)*, **Build output directory:** `/`. (Uses `_headers`.)

You'll end up with a host URL like `partner-platform.netlify.app`. **Verify it loads**, then continue.

## Step 2 — attach the custom domain
1. In the host dashboard → **Domains / Custom domains → Add** `wealthpartner.smallcase.com`.
2. The host shows a **DNS target** (e.g. `partner-platform.netlify.app`, or a Vercel/CF CNAME target).
3. Send smallcase's DNS/infra team this record to add in the **smallcase.com** zone:

   ```
   wealthpartner   CNAME   <host-target>      ; e.g. partner-platform.netlify.app
   ```

   - This is the part **only smallcase infra can do** — it's their domain.
   - For Vercel you may instead be given `cname.vercel-dns.com`; use whatever the host shows.
4. Once DNS propagates, the host **auto-provisions TLS** for `wealthpartner.smallcase.com`. Visit it over HTTPS.

## Step 3 — (optional) put it in Git first
```bash
cd partner-platform-prototype
git add -A && git commit -m "Partner Platform prototype"
git remote add origin <your repo url>   # GitHub/GitLab/internal
git push -u origin main
```
(The repo is already initialized with an initial commit.)

---

## If you later want it gated
You chose **public**. To lock it down without re-architecting:
- **Netlify:** add a `_headers` Basic-Auth rule or use Netlify Identity / password protection (Pro).
- **Cloudflare:** put a **Cloudflare Access** policy (email/SSO) in front of the Pages project.
- **Internal:** serve via smallcase SSO / VPN / IP allowlist instead of a managed host.

## Production hardening (beyond this prototype)
- Pre-compile the JSX (Vite/esbuild) instead of in-browser Babel, and self-host React/Tailwind to drop the CDN dependency and speed up load.
- Replace the mock data + simulated flows with the real broker/subscription/TCS integrations.

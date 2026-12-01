# Tregoning Maintenance — public site

Static site for the new blog/updates pages, replacing the old Wix site. Built
by a small Node script (`scripts/build.mjs`) that pulls published blog posts
and posted microblog updates straight from the Neon Postgres database used by
the CRM, and renders them as plain static HTML served by GitHub Pages.

## How it updates

A GitHub Actions workflow (`.github/workflows/build.yml`) rebuilds and
redeploys the site:
- on every push to `main`
- every 30 minutes on a schedule, so a post saved from the CRM appears
  without anyone touching this repo
- on demand via the Actions tab ("Run workflow")

## One-time setup needed

In this repo's **Settings → Secrets and variables → Actions**, add a secret:

- `DATABASE_URL` — the Neon connection string for the `tregoning-crm` project
  (Dashboard → Connection string in the Neon console). This must be entered
  directly in GitHub's own secret form, not pasted anywhere else.

Also set **Settings → Pages → Build and deployment → Source** to
**GitHub Actions** (not "Deploy from a branch") so the workflow's deploy step
is the one that publishes the site.

## Local build

```
npm install
DATABASE_URL=postgresql://... npm run build
```

Output goes to `dist/`, which is what gets deployed — nothing else in the
repo is served directly.

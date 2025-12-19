# Base44 App

## Deploy to Vercel via GitHub Actions

This repo includes a GitHub Actions workflow that builds with Vite and deploys to Vercel for both preview (PRs) and production (push to `main`).

### 1) Configure GitHub Secrets

Add these repository secrets in GitHub → Settings → Secrets and variables → Actions:

- `VERCEL_TOKEN`: A Vercel Personal Token
- `VERCEL_ORG_ID`: Your Vercel Organization ID
- `VERCEL_PROJECT_ID`: Your Vercel Project ID

You can find Org/Project IDs in the Vercel Dashboard (Settings → General) or by using the Vercel CLI (`vercel link` locally to see/write `.vercel/project.json`).

### 2) Workflow Triggers

- Pull Requests → Preview deployment (also comments the preview URL on the PR and adds it to the run summary)
- Push to `main` → Production deployment (adds the URL to the run summary)

### 3) Build Configuration

The Vercel build uses `vercel.json` with `@vercel/static-build` and outputs to `dist` via `npm run build` (Vite).

### 4) Local Test (optional)

To emulate CI steps locally:

```bash
npm ci
npm run build
npx vercel pull --yes --environment=preview --token=$VERCEL_TOKEN
npx vercel build --token=$VERCEL_TOKEN
npx vercel deploy --prebuilt --token=$VERCEL_TOKEN
```

For production builds, swap `--environment=preview` with `--environment=production` and add `--prod` to the `build` and `deploy` commands.


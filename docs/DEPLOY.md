# Deploy and go live

The repo is committed locally on the `main` branch. These are the steps that need your accounts, so they are left for you to run.

## 1. Push to GitHub

```bash
gh repo create helm --public --source . --remote origin --push
```

Or create an empty repo in the GitHub UI and then:

```bash
git remote add origin https://github.com/YOUR_USERNAME/helm.git
git push -u origin main
```

## 2. Deploy to Vercel

1. Go to vercel.com and import the GitHub repo.
2. Framework preset is detected as Next.js. Keep the defaults.
3. Deploy. No environment variables are needed for the demo.
4. Copy the deployment URL into the README and into the portfolio section.

The demo runs in demo mode with no configuration, so the first deploy is a working dashboard.

## 3. Set metadataBase

In [app/layout.tsx](../app/layout.tsx), update `metadataBase` to the real Vercel URL so Open Graph images resolve.

## 4. Go live, optional

In the Vercel project settings, add the environment variables from [.env.example](../.env.example).

- Set `MODE=live`.
- Add credentials for the sources you want. Each source left blank is skipped.
- Add `SLACK_WEBHOOK_URL` to receive alerts in Slack.
- Redeploy.

Meta Ads, Shopify and HubSpot work with a single token each. GA4 and Google Ads need an auth library added to their live connectors, documented inline in those files.

## 5. Custom domain, optional

Add a domain in the Vercel project settings if you want a branded URL for the demo.

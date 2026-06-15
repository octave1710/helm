# Deploy and go live

The repo is committed locally on the `main` branch. These steps need your accounts, so they are left for you to run.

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
3. Deploy. No environment variables are needed. The landing, demo, data explorer, upload flow and the rules based brief all work out of the box.
4. Copy the deployment URL into the README and the portfolio section.

## 3. Set metadataBase

The production URL is shown in Vercel under the project, in the Domains tab. It looks like `https://your-project.vercel.app`, or your custom domain once added.

In [app/layout.tsx](../app/layout.tsx), find the `metadata` export and replace the `metadataBase` value `https://helm-demo.vercel.app` with that URL. This makes the Open Graph image resolve when the link is shared.

## 4. Enable the AI brief (optional)

The dashboard and the rules based brief cost nothing. The AI brief calls a model, so it is gated.

1. Create an OpenRouter key at openrouter.ai. One key covers Gemini, DeepSeek, GPT and Claude.
2. In Vercel project settings, add environment variables:
   - `OPENROUTER_API_KEY` your key
   - `ACCESS_KEYS` a comma separated list of keys you invent and hand to testers, for example `octave-demo,partner-acme`
   - `BRIEF_MODEL` optional, defaults to `google/gemini-2.5-flash`
   - `BRIEF_DAILY_CAP` and `BRIEF_PER_KEY_CAP` optional credit guardrails
3. Redeploy.

Until both `OPENROUTER_API_KEY` and `ACCESS_KEYS` are set, the AI button serves the free rules based brief, so the demo never burns credits.

To compare models on real output before you pick a default:

```bash
OPENROUTER_API_KEY=sk-... npx tsx scripts/benchmark-models.ts
```

## 5. Receive access requests (optional)

The request access form works without setup, it logs to the server. To get the emails:

1. Create a Resend key at resend.com.
2. Add `RESEND_API_KEY` and `WAITLIST_NOTIFY_EMAIL` in Vercel.
3. Redeploy. Each request now lands in your inbox, your demand signal.

## 6. Go live on real data (optional)

Set `MODE=live` and fill the connector credentials in [.env.example](../.env.example). Meta, Shopify and HubSpot work with a single token each. GA4 and Google Ads need an auth library added to their live connectors, documented inline in those files.

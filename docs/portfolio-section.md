# Helm. Portfolio detail section

Drop-in copy and structure for the portfolio site. Written to match a technical-editorial voice. No em dashes, no colon constructions in prose, no filler.

---

## Short description (cards and listings)

A real-time marketing command center that unifies Google Ads, Meta, GA4, Shopify and HubSpot into one normalized dashboard with ROAS and CPA monitoring and automated alerts. Runs on synthetic data out of the box, switches to live data by swapping credentials.

## One line

One dashboard for five marketing sources, with blended ROAS, per-channel efficiency and alerts that fire before the weekly report.

## The problem

Marketing performance is scattered across five or more tools. Spend sits in the ad platforms, revenue in the store, traffic in analytics, pipeline in the CRM. Blended ROAS needs a manual export every time someone asks for it. Problems surface late because nobody is watching the numbers between reports.

## What I built

Helm is the unifying layer. Every source maps into one schema behind a single connector interface. A pure metrics engine computes blended and per-channel performance. A rules engine flags ROAS drops, CPA overruns, spend anomalies and conversion tracking gaps, and posts them to Slack.

The project has two jobs. It is proof that I build production systems, and it is a deployable asset a company can point at their own data.

## Architecture highlights

- A single connector interface with two implementations per source, demo and live, selected by one mode flag. The dashboard never knows which is active.
- A normalized daily record keyed by date, source, channel and campaign, so the metrics engine is source agnostic and adding a source is a contained task.
- A seeded synthetic data generator built with real marketing logic. Weekly and annual seasonality, diminishing returns on spend, a correlated funnel, and injected anomalies for the alerts to catch.
- Attribution modeled the way a marketer reads it. Store revenue holds steady through a tracking gap while tracked conversions vanish, which is how a broken tag actually looks.

![Architecture](architecture.svg)

## Stack

Next.js 14 App Router, TypeScript, Tailwind CSS, Recharts. Deployed on Vercel. Mobile responsive.

## Result

A recruiter or a prospective client opens the live demo and sees a working command center in five seconds. The same dashboard runs on real data after a credentials swap, with the path documented end to end.

## Links

- Live demo, add the Vercel URL
- Source, add the GitHub URL

## Suggested embed

Use the live demo in an iframe or a linked screenshot. The dashboard is built to be shown.

```html
<a href="LIVE_DEMO_URL" target="_blank" rel="noopener">
  <img src="dashboard-desktop.png" alt="Helm marketing command center" />
</a>
```

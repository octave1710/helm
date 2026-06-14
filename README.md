# Helm

Unified marketing performance command center. Helm pulls Google Ads, Meta Ads, GA4, Shopify and HubSpot into one normalized real-time dashboard with ROAS and CPA monitoring and automated alerts.

It runs out of the box on realistic synthetic data. Swap in API credentials and it runs on real data. Nothing else changes.

**Live demo** placeholder, deploy to Vercel and drop the link here.

Stack is Next.js 14 App Router, TypeScript, Tailwind CSS and Recharts.

![Helm dashboard](docs/screenshots/dashboard-desktop.png)

## Why this exists

Marketing teams read their numbers across five or more tabs. Spend lives in the ad platforms, revenue lives in the store, traffic lives in analytics, pipeline lives in the CRM. Nobody sees blended ROAS without a manual export.

Helm is the layer that unifies them. Every source maps into one schema, a metrics engine computes blended and per-channel performance, and a rules engine flags problems before someone notices them in a weekly report.

The demo proves the system works. The architecture makes it deployable on a real account.

## Architecture

```mermaid
flowchart LR
  subgraph S[Data sources]
    GA[Google Ads]
    MA[Meta Ads]
    G4[GA4]
    SH[Shopify]
    HS[HubSpot]
  end
  subgraph C[Connector interface]
    direction TB
    D[demo]
    L[live]
  end
  S --> C
  C -->|MODE flag| NR[NormalizedRecord]
  NR --> ME[Metrics engine]
  NR --> AE[Alerts engine]
  ME --> UI[Dashboard]
  AE --> UI
  AE --> SLACK[Slack webhook]
```

A rendered version lives in [docs/architecture.svg](docs/architecture.svg).

### Connector abstraction

The most important boundary in the codebase is one interface.

```ts
interface Connector {
  source: SourceId;
  label: string;
  fetchDailyMetrics(range: DateRange): Promise<NormalizedRecord[]>;
}
```

Every source implements it twice. A demo implementation returns synthetic data. A live implementation calls the real API using credentials from environment variables. Each source folder exports one connector, chosen by a single `MODE` flag.

```
lib/connectors/google-ads/
  index.ts   picks demo or live by MODE
  demo.ts    synthetic data
  live.ts    real API call
```

Nothing above this line knows or cares which mode is active. That separation is what makes the swap from demo to live trivial.

### Normalized schema

Every connector maps its raw output into one model, so the metrics engine is source agnostic. One record is one day, for one source, channel and campaign.

```ts
interface NormalizedRecord {
  date: string;            // YYYY-MM-DD
  source: SourceId;
  channel: Channel;
  campaign: string;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  sessions: number;
  orders: number;
  newCustomers: number;
  returningCustomers: number;
  leads: number;
  mqls: number;
  sqls: number;
  pipelineValue: number;
  wonRevenue: number;
}
```

Adding a new source is a contained task. Implement the interface, map to this record, add one line to the registry.

### Synthetic data

The demo data is generated from a fixed seed, so it is identical on every run. It is built with marketing logic, not uniform noise.

- 18 months of daily data
- Weekly seasonality that differs by channel. Intent channels dip on weekends, social lifts on weekends.
- Annual seasonality with a strong fourth quarter and a summer lull
- Channel-appropriate CTR, CPC and CVR ranges. Search, social, shopping and display all behave differently.
- Diminishing returns. As spend rises past a channel saturation point, conversion rate is scaled down, so marginal ROAS declines.
- A correlated funnel. Spend buys clicks, clicks become sessions, sessions convert, conversions carry revenue.
- Injected anomalies. A CPC spike, a ROAS drop and a conversion tracking gap, so the alerts engine has real incidents to catch.

Attribution is modeled the way a marketer reads it. Ad platforms report their own attributed conversion value. Shopify is the store revenue ground truth and holds steady through a tracking gap, which is how a broken tag actually looks. Spend continues, tracked conversions vanish, store revenue does not.

You can inspect the generated data without the UI.

```bash
npx tsx scripts/realism-check.ts
```

### Metrics engine

Pure functions over the normalized records. The engine computes spend, revenue, ROAS, CPA, CAC, CTR, CVR and AOV, blended and per channel and per campaign, with period over period and year over year deltas. Because it is pure, it runs on the server for the first paint and in the browser on every filter change with no refetch.

### Alerts engine

A rules engine evaluates thresholds against the latest data. ROAS below target, CPA above ceiling, a spend anomaly against the trailing average, a conversion tracking gap, and chronic channel underperformance. Every rule produces an alert with a severity, a metric, a message and a date. Thresholds live in one config file, [lib/config.ts](lib/config.ts).

In demo mode alerts render in the in-app feed. In live mode they also POST to a Slack incoming webhook.

## Demo versus live

| | Demo | Live |
| --- | --- | --- |
| Data | Synthetic, seeded | Real APIs |
| Credentials | None | Environment variables |
| External dependencies | None | The source APIs you connect |
| Alerts | In-app feed | In-app feed and Slack |

The flag is `MODE`. Demo is the default.

## Setup

```bash
npm install
npm run dev
```

Open http://localhost:3000. That is the full dashboard on demo data, no configuration needed.

### Going live

1. Copy `.env.example` to `.env.local`.
2. Set `MODE=live`.
3. Fill the credentials for the sources you want. Any source left blank returns empty and is skipped, so you can connect one at a time.
4. Restart.

The same dashboard now runs on your data. Every credential is documented in [.env.example](.env.example).

Meta Ads, Shopify and HubSpot live connectors work with a single token each. GA4 and Google Ads need an auth library for their OAuth and service account flows. Those two live files are documented integration points with the exact request shape filled in, so the work left is wiring the client.

## Project structure

```
app/                  layout, dashboard page, alerts API route
components/
  dashboard/          KPI row, charts, table, alert feed, filters
  ui/                 card, badge, delta primitives
  providers/          client state for range and channel filter
lib/
  types.ts            normalized schema
  config.ts           MODE, targets, alert thresholds
  connectors/         one folder per source, demo and live
  synth/              seeded generator, seasonality, anomalies
  metrics/            pure engine, deltas, KPI composition
  alerts/             rules, engine, Slack
  data/               aggregation across connectors
scripts/              realism check
docs/                 architecture diagram, screenshots
```

## Scripts

```bash
npm run dev         # local development
npm run build       # production build
npm run start       # serve the production build
npm run typecheck   # tsc, no emit
npm run lint        # next lint
```

## Deploy

Push to GitHub, import the repo in Vercel, deploy. No environment variables are required for the demo. For live mode, add the variables from `.env.example` in the Vercel project settings.

## Screenshots

Desktop and mobile captures live in [docs/screenshots](docs/screenshots).

![Helm on mobile](docs/screenshots/dashboard-mobile.png)

## Notes

The visual system uses CSS design tokens in [app/globals.css](app/globals.css). Change the token values to match a brand and the whole dashboard follows.

Built by Octave Alliot-Herbin.

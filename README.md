# Helm

The marketing brief that tells you what to change.

Helm unifies Google Ads, Meta, GA4, Shopify and HubSpot into one normalized view, scores the data for quality, then writes a decision brief. What to move, why, and the projected impact. It runs on realistic demo data out of the box, and anyone can upload their own platform exports and see it run on their numbers.

**Live demo** add the Vercel URL here.

Stack is Next.js 14 App Router, TypeScript, Tailwind, Recharts and Framer Motion, with a provider agnostic LLM layer through OpenRouter.

![Helm](docs/screenshots/landing-desktop.png)

## Why this exists

Marketing performance lives in five tools and the story lives nowhere. Teams export, paste and reconcile for hours, then still cannot tell the CFO which channel is profitable this week. Dashboards add more screens, not more clarity.

Helm is the layer that reads everything and hands back a decision. The dashboard is there when you want the detail. The brief is the product.

## Three ways to use it

1. **Live demo.** Open `/demo` and `/brief` on two years of realistic synthetic data. No setup.
2. **Your own data.** Open `/try`, drop your Google Ads, Meta, GA4 or Shopify exports, and the same dashboard and brief run on your numbers. Files are parsed in the browser and never uploaded.
3. **The data.** Open `/explore` to see the normalized schema every source maps into.

## Architecture

```mermaid
flowchart LR
  subgraph IN[Inputs]
    API[Platform APIs]
    CSV[CSV exports]
    DEMO[Seeded demo data]
  end
  API --> CONN[Connector interface]
  DEMO --> CONN
  CSV --> IMP[Import + parsers]
  CONN --> NR[NormalizedRecord]
  IMP --> NR
  NR --> DQ[Data quality agent]
  NR --> ME[Metrics engine]
  ME --> SNAP[Brief snapshot]
  DQ --> UI[Dashboard]
  ME --> UI
  SNAP --> BRIEF[Brief engine]
  BRIEF --> RULES[Rules composer, free]
  BRIEF --> LLM[OpenRouter, gated]
  RULES --> OUT[Intelligence brief]
  LLM --> OUT
```

Rendered diagram in [docs/architecture.svg](docs/architecture.svg).

### Connector interface

Every data source implements one interface, twice. A demo implementation returns synthetic data. A live implementation calls the real API from environment variables. A single `MODE` flag picks which loads, and nothing above that line knows the difference. CSV exports enter through the same normalized record, so an uploaded file and a live API are identical downstream.

### Normalized schema

One daily record keyed by date, source, channel and campaign, carrying spend, impressions, clicks, conversions, revenue, plus analytics, commerce and CRM fields. The metrics engine is pure and source agnostic. Adding a source is a contained task.

### Data quality agent

Before any conclusion, a rules based scan grades the data A to F across completeness, consistency, accuracy, temporal integrity and cross source coherence. It is deterministic and free, no model involved. It catches clicks above impressions, date gaps, outliers, negative values, and tracking gaps where spend runs with zero conversions. This is what makes the brief defendable.

### The brief

The brief comes in two forms behind one shape.

- **Rules composer.** Deterministic, instant, free. It powers the public sample brief and is the fallback when no model is configured.
- **AI brief.** Routed through OpenRouter, so any model works by changing one string. The model sees only the computed snapshot, never raw rows, and is told to ground every claim in it. That keeps it cheap and stops it inventing numbers.

Both produce a headline, a causal narrative, ranked reallocation moves with projected impact and confidence, audiences to review, watch outs, and a checklist for the week. Pick a period of 7, 14 or 30 days. Export to PDF from the browser.

### Model choice

The brief is a grounded, structured task, so a cheap model does it well. Honest ranking for this job:

| Model | Quality | Cost | Use |
| --- | --- | --- | --- |
| Gemini 2.5 Flash | A- | very low | default |
| DeepSeek V3 | A- | very low | strong value alternate |
| GPT-5 mini | A- | low | most reliable JSON |
| Claude Sonnet 4.6 | A | mid | premium toggle |

Compare them on real output with `npx tsx scripts/benchmark-models.ts`.

## Gating and cost

The dashboard, the data explorer, the upload flow and the rules brief cost nothing and are open. Only the AI brief calls a model, so it is gated by an access key, rate limited per key, and capped globally. Until an OpenRouter key and at least one access key are set, the AI button serves the free rules brief. Visitors can request access through a form, which doubles as a demand signal.

## Setup

```bash
npm install
npm run dev
```

Open http://localhost:3000. The full product runs on demo data with no configuration.

## Scripts

```bash
npm run dev         # local development
npm run build       # production build
npm run start       # serve the production build
npm run typecheck   # tsc, no emit
```

## Going live

Copy `.env.example` to `.env.local`. To enable the AI brief, set `OPENROUTER_API_KEY` and `ACCESS_KEYS`. To run on real data, set `MODE=live` and the connector credentials. Every variable is documented in [.env.example](.env.example), and the full path is in [docs/DEPLOY.md](docs/DEPLOY.md).

## Project structure

```
app/            landing, demo, brief, explore, try, api routes
components/
  landing/      hero and sections
  dashboard/    KPIs, charts, table, alerts
  brief/        brief view and studio
  try/          upload flow
  explore/      data explorer
  quality/      health panel
  site/ ui/     nav, footer, primitives, motion
lib/
  types.ts      normalized schema
  config.ts     MODE, targets, thresholds, models, gating
  connectors/   one folder per source, demo and live
  import/       CSV parsers, detection, sample exports
  quality/      data quality engine
  synth/        seeded generator with marketing logic
  metrics/      pure engine, deltas, KPI composition
  brief/        snapshot, rules composer, LLM, picker
  alerts/       rules, engine, Slack
  gating.ts     access keys and rate limits
scripts/        realism check, model benchmark
docs/           architecture, screenshots, deploy, portfolio section
```

## Screenshots

More in [docs/screenshots](docs/screenshots).

![Dashboard](docs/screenshots/demo-dark.png)
![Brief](docs/screenshots/brief-dark.png)

## Notes

The visual system uses CSS design tokens in [app/globals.css](app/globals.css). Change the token values to retheme the whole product.

Built by Octave Alliot-Herbin.

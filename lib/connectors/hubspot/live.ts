/**
 * HubSpot live connector. Reads deals and contacts from the CRM v3 API and maps
 * them into the daily lead funnel: leads, MQLs, SQLs, pipeline value and won
 * revenue. Auth is a single private app access token. Returns an empty array
 * without credentials.
 */

import type { Connector } from "@/lib/connectors/types";
import { type DateRange, type NormalizedRecord, emptyRecord } from "@/lib/types";

const BASE = "https://api.hubapi.com";

interface DealResult {
  properties: {
    amount?: string;
    dealstage?: string;
    createdate?: string;
    closedate?: string;
  };
}

interface ContactResult {
  properties: {
    createdate?: string;
    lifecyclestage?: string;
  };
}

interface SearchResponse<T> {
  results?: T[];
  paging?: { next?: { after?: string } };
}

interface FunnelBucket {
  leads: number;
  mqls: number;
  sqls: number;
  pipelineValue: number;
  wonRevenue: number;
}

function emptyBucket(): FunnelBucket {
  return { leads: 0, mqls: 0, sqls: 0, pipelineValue: 0, wonRevenue: 0 };
}

async function searchAll<T>(
  object: string,
  token: string,
  range: DateRange,
  dateProperty: string,
  properties: string[],
): Promise<T[]> {
  const since = new Date(`${range.start}T00:00:00Z`).getTime();
  const until = new Date(`${range.end}T23:59:59Z`).getTime();
  const out: T[] = [];
  let after: string | undefined;

  do {
    const body = {
      filterGroups: [
        {
          filters: [
            { propertyName: dateProperty, operator: "GTE", value: String(since) },
            { propertyName: dateProperty, operator: "LTE", value: String(until) },
          ],
        },
      ],
      properties,
      limit: 100,
      after,
    };
    const res = await fetch(`${BASE}/crm/v3/objects/${object}/search`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      console.error(`[hubspot] ${object} search failed with status ${res.status}`);
      break;
    }
    const json = (await res.json()) as SearchResponse<T>;
    out.push(...(json.results ?? []));
    after = json.paging?.next?.after;
  } while (after);

  return out;
}

export const hubspotLive: Connector = {
  source: "hubspot",
  label: "HubSpot",
  async fetchDailyMetrics(range: DateRange): Promise<NormalizedRecord[]> {
    const token = process.env.HUBSPOT_ACCESS_TOKEN;
    if (!token) return [];

    const buckets = new Map<string, FunnelBucket>();
    const bucket = (date: string) => {
      const b = buckets.get(date) ?? emptyBucket();
      buckets.set(date, b);
      return b;
    };

    const contacts = await searchAll<ContactResult>("contacts", token, range, "createdate", [
      "createdate",
      "lifecyclestage",
    ]);
    for (const c of contacts) {
      const created = c.properties.createdate;
      if (!created) continue;
      const date = created.slice(0, 10);
      const b = bucket(date);
      b.leads += 1;
      const stage = c.properties.lifecyclestage;
      if (stage === "marketingqualifiedlead" || stage === "salesqualifiedlead") b.mqls += 1;
      if (stage === "salesqualifiedlead") b.sqls += 1;
    }

    const deals = await searchAll<DealResult>("deals", token, range, "createdate", [
      "amount",
      "dealstage",
      "createdate",
      "closedate",
    ]);
    for (const d of deals) {
      const created = d.properties.createdate;
      if (!created) continue;
      const amount = Number(d.properties.amount ?? 0);
      bucket(created.slice(0, 10)).pipelineValue += amount;
      if (d.properties.dealstage === "closedwon" && d.properties.closedate) {
        bucket(d.properties.closedate.slice(0, 10)).wonRevenue += amount;
      }
    }

    return [...buckets.entries()].map(([date, b]) => ({
      ...emptyRecord({ date, source: "hubspot", channel: "direct", campaign: "Inbound Pipeline" }),
      leads: b.leads,
      mqls: b.mqls,
      sqls: b.sqls,
      pipelineValue: Math.round(b.pipelineValue * 100) / 100,
      wonRevenue: Math.round(b.wonRevenue * 100) / 100,
    }));
  },
};

/**
 * Shopify live connector. Pulls orders from the Admin REST API and aggregates
 * them into daily store revenue, order count and new versus returning split.
 * Auth is a single Admin API access token. Returns an empty array without
 * credentials.
 */

import type { Connector } from "@/lib/connectors/types";
import { type DateRange, type NormalizedRecord, emptyRecord } from "@/lib/types";

interface ShopifyOrder {
  created_at: string;
  total_price: string;
  customer?: { orders_count?: number } | null;
}

interface OrdersResponse {
  orders?: ShopifyOrder[];
}

interface DailyBucket {
  revenue: number;
  orders: number;
  newCustomers: number;
}

function nextPageInfo(linkHeader: string | null): string | undefined {
  if (!linkHeader) return undefined;
  for (const part of linkHeader.split(",")) {
    const match = part.match(/<([^>]+)>;\s*rel="next"/);
    if (match) {
      const url = new URL(match[1]);
      return url.searchParams.get("page_info") ?? undefined;
    }
  }
  return undefined;
}

export const shopifyLive: Connector = {
  source: "shopify",
  label: "Shopify",
  async fetchDailyMetrics(range: DateRange): Promise<NormalizedRecord[]> {
    const domain = process.env.SHOPIFY_STORE_DOMAIN;
    const token = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;
    if (!domain || !token) return [];
    const version = process.env.SHOPIFY_API_VERSION || "2024-10";

    const buckets = new Map<string, DailyBucket>();
    let pageInfo: string | undefined;

    do {
      const params = new URLSearchParams({ status: "any", limit: "250" });
      if (pageInfo) {
        params.set("page_info", pageInfo);
      } else {
        params.set("created_at_min", `${range.start}T00:00:00Z`);
        params.set("created_at_max", `${range.end}T23:59:59Z`);
        params.set("fields", "created_at,total_price,customer");
      }

      const res = await fetch(
        `https://${domain}/admin/api/${version}/orders.json?${params.toString()}`,
        { headers: { "X-Shopify-Access-Token": token } },
      );
      if (!res.ok) {
        console.error(`[shopify] orders request failed with status ${res.status}`);
        break;
      }

      const json = (await res.json()) as OrdersResponse;
      for (const order of json.orders ?? []) {
        const date = order.created_at.slice(0, 10);
        const bucket = buckets.get(date) ?? { revenue: 0, orders: 0, newCustomers: 0 };
        bucket.revenue += Number(order.total_price ?? 0);
        bucket.orders += 1;
        if ((order.customer?.orders_count ?? 1) <= 1) bucket.newCustomers += 1;
        buckets.set(date, bucket);
      }

      pageInfo = nextPageInfo(res.headers.get("link"));
    } while (pageInfo);

    return [...buckets.entries()].map(([date, b]) => ({
      ...emptyRecord({ date, source: "shopify", channel: "direct", campaign: "Online Store" }),
      revenue: Math.round(b.revenue * 100) / 100,
      orders: b.orders,
      newCustomers: b.newCustomers,
      returningCustomers: Math.max(0, b.orders - b.newCustomers),
    }));
  },
};

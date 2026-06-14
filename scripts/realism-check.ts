/* Realism check for the synthetic generator. Run: npx tsx scripts/realism-check.ts */
import { generateDataset } from "@/lib/synth/generator";

type R = Record<string, number> & { date: string; source: string; channel: string; campaign: string };

const recs = generateDataset() as unknown as R[];
const PAID = new Set(["google_ads", "meta_ads"]);
const sum = (rs: R[], f: string) => rs.reduce((a, r) => a + (r[f] as number), 0);
const n2 = (x: number) => (Math.round(x * 100) / 100).toLocaleString("en-US");

const dates = [...new Set(recs.map((r) => r.date))].sort();
const paid = recs.filter((r) => PAID.has(r.source));

console.log("=== COVERAGE ===");
console.log("records:", recs.length, "| days:", dates.length, "|", dates[0], "->", dates[dates.length - 1]);

const spend = sum(paid, "spend");
const rev = sum(paid, "revenue");
const conv = sum(paid, "conversions");
const clicks = sum(paid, "clicks");
const impr = sum(paid, "impressions");
console.log("\n=== BLENDED PAID (whole window) ===");
console.log("spend $", n2(spend), "| attributed rev $", n2(rev));
console.log("ROAS", (rev / spend).toFixed(2), "| CPA $", (spend / conv).toFixed(2), "| CVR", (100 * conv / clicks).toFixed(2) + "%", "| CTR", (100 * clicks / impr).toFixed(2) + "%");

console.log("\n=== PER CHANNEL (paid) ===");
for (const ch of ["search", "shopping", "social", "video", "display"]) {
  const rs = paid.filter((r) => r.channel === ch);
  const s = sum(rs, "spend"), v = sum(rs, "revenue");
  console.log(ch.padEnd(9), "spend $", n2(s).padStart(12), "ROAS", (v / s).toFixed(2));
}

console.log("\n=== WEEKDAY vs WEEKEND (avg daily paid spend) ===");
const byDow: number[][] = Array.from({ length: 7 }, () => []);
const dailySpend = new Map<string, number>();
for (const r of paid) dailySpend.set(r.date, (dailySpend.get(r.date) ?? 0) + (r.spend as number));
for (const [d, s] of dailySpend) byDow[new Date(d + "T00:00:00Z").getUTCDay()].push(s);
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
byDow.forEach((a, i) => console.log(names[i], "$", n2(avg(a))));

console.log("\n=== MONTHLY paid spend (annual seasonality) ===");
const byMonth = new Map<string, number>();
for (const r of paid) {
  const m = r.date.slice(0, 7);
  byMonth.set(m, (byMonth.get(m) ?? 0) + (r.spend as number));
}
[...byMonth.entries()].sort().forEach(([m, s]) => console.log(m, "$", n2(s)));

console.log("\n=== LAST 35 DAYS blended ROAS (anomaly visibility) ===");
const last = dates.slice(-35);
for (const d of last) {
  const dp = paid.filter((r) => r.date === d);
  const s = sum(dp, "spend"), v = sum(dp, "revenue"), c = sum(dp, "conversions");
  const roas = v / s;
  const flag = roas < 1.5 ? "  <-- LOW ROAS" : c === 0 ? "  <-- ZERO CONV" : "";
  console.log(d, "ROAS", roas.toFixed(2), "spend $", n2(s).padStart(10), "conv", String(c).padStart(4), flag);
}

console.log("\n=== STORE (shopify) + CRM (hubspot) totals ===");
const shop = recs.filter((r) => r.source === "shopify");
const hub = recs.filter((r) => r.source === "hubspot");
console.log("store revenue $", n2(sum(shop, "revenue")), "| orders", n2(sum(shop, "orders")), "| AOV $", (sum(shop, "revenue") / sum(shop, "orders")).toFixed(2));
console.log("new vs returning:", n2(sum(shop, "newCustomers")), "/", n2(sum(shop, "returningCustomers")));
console.log("leads", n2(sum(hub, "leads")), "| MQL", n2(sum(hub, "mqls")), "| SQL", n2(sum(hub, "sqls")), "| won $", n2(sum(hub, "wonRevenue")));

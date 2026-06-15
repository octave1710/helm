import { fullRange, loadAllMetrics } from "@/lib/data/aggregate";
import { isoAddDays } from "@/lib/dates";
import type { Channel, SourceId } from "@/lib/types";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { Container } from "@/components/ui/Container";
import { DataExplorer, type ExplorerSummary } from "@/components/explore/DataExplorer";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const range = fullRange();
  const records = await loadAllMetrics(range);

  const sourceCounts = new Map<SourceId, number>();
  const channelCounts = new Map<Channel, number>();
  for (const r of records) {
    sourceCounts.set(r.source, (sourceCounts.get(r.source) ?? 0) + 1);
    channelCounts.set(r.channel, (channelCounts.get(r.channel) ?? 0) + 1);
  }

  const summary: ExplorerSummary = {
    totalRows: records.length,
    start: range.start,
    end: range.end,
    bySource: [...sourceCounts.entries()].map(([source, count]) => ({ source, count })),
    byChannel: [...channelCounts.entries()].map(([channel, count]) => ({ channel, count })),
  };

  const recentStart = isoAddDays(range.end, -119);
  const recent = records.filter((r) => r.date >= recentStart);

  return (
    <div className="min-h-screen">
      <Nav />
      <main>
        <Container className="py-10">
          <header className="mb-6">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Data explorer</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              The normalized model behind the dashboard. Every source maps into one record shape. This is the
              synthetic demo data, two years deep, the same schema your exports map into.
            </p>
          </header>
          <DataExplorer records={recent} summary={summary} />
        </Container>
      </main>
      <Footer />
    </div>
  );
}

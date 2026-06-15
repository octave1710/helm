import { evaluateAlerts } from "@/lib/alerts/engine";
import { fullRange, loadAllMetrics } from "@/lib/data/aggregate";
import { buildSnapshot } from "@/lib/brief/snapshot";
import { isoAddDays } from "@/lib/dates";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { BriefStudio } from "@/components/brief/BriefStudio";

export const dynamic = "force-dynamic";

const PERIODS = [
  { label: "Last 7 days", days: 7 },
  { label: "Last 14 days", days: 14 },
  { label: "Last 30 days", days: 30 },
];

export default async function BriefPage() {
  const range = fullRange();
  const records = await loadAllMetrics(range);
  const alerts = evaluateAlerts(records, range.end).map((a) => ({
    severity: a.severity,
    title: a.title,
    message: a.message,
  }));

  const periods = PERIODS.map((p) => ({
    label: p.label,
    snapshot: buildSnapshot(
      records,
      { start: isoAddDays(range.end, -(p.days - 1)), end: range.end },
      p.label,
      alerts,
    ),
  }));

  return (
    <div className="min-h-screen">
      <Nav />
      <main>
        <Container className="py-10">
          <header className="no-print mb-6">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Intelligence brief</h1>
              <Badge tone="accent">Demo data</Badge>
            </div>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              The rules engine writes this instantly and free. Pick a model and generate the AI version for a
              sharper narrative. On the demo it runs on sample data. Upload your own on the try page.
            </p>
          </header>
          <BriefStudio periods={periods} />
        </Container>
      </main>
      <Footer />
    </div>
  );
}

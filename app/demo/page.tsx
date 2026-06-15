import { MODE } from "@/lib/config";
import { evaluateAlerts } from "@/lib/alerts/engine";
import { fullRange, loadAllMetrics } from "@/lib/data/aggregate";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { Dashboard } from "@/components/dashboard/Dashboard";

export const dynamic = "force-dynamic";

export default async function DemoPage() {
  const range = fullRange();
  const records = await loadAllMetrics(range);
  const alerts = evaluateAlerts(records, range.end);

  return (
    <div className="min-h-screen">
      <Nav />
      <main>
        <Dashboard
          records={records}
          fullStart={range.start}
          fullEnd={range.end}
          alerts={alerts}
          mode={MODE}
        />
      </main>
      <Footer />
    </div>
  );
}

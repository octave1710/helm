import { MODE } from "@/lib/config";
import { evaluateAlerts } from "@/lib/alerts/engine";
import { fullRange, loadAllMetrics } from "@/lib/data/aggregate";
import { Dashboard } from "@/components/dashboard/Dashboard";

// Demo data is anchored to the current day, so render per request to stay fresh.
export const dynamic = "force-dynamic";

export default async function Page() {
  const range = fullRange();
  const records = await loadAllMetrics(range);
  const alerts = evaluateAlerts(records, range.end);

  return (
    <main>
      <Dashboard
        records={records}
        fullStart={range.start}
        fullEnd={range.end}
        alerts={alerts}
        mode={MODE}
      />
    </main>
  );
}

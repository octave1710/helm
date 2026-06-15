import clsx from "clsx";
import { Card, CardHeader } from "@/components/ui/Card";
import { DIMENSION_LABELS, type HealthGrade, type QualityReport } from "@/lib/quality/types";

const GRADE_TONE: Record<HealthGrade, string> = {
  A: "text-positive",
  B: "text-positive",
  C: "text-warn",
  D: "text-warn",
  F: "text-negative",
};

const DOT: Record<string, string> = {
  must: "bg-negative",
  should: "bg-warn",
  nice: "bg-faint",
};

export function QualityPanel({ report }: { report: QualityReport }) {
  return (
    <Card>
      <CardHeader
        title="Data quality"
        subtitle="Scored before any conclusion is drawn"
        action={
          <div className="flex items-center gap-2">
            <span className="mono-label">Health</span>
            <span className={clsx("font-display text-2xl font-semibold", GRADE_TONE[report.overall.grade])}>
              {report.overall.grade}
            </span>
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-5">
        {report.dimensions.map((d) => (
          <div key={d.dimension} className="bg-surface p-3 text-center">
            <div className={clsx("font-display text-xl font-semibold", GRADE_TONE[d.grade])}>{d.grade}</div>
            <div className="mt-1 text-2xs leading-tight text-muted">{DIMENSION_LABELS[d.dimension]}</div>
          </div>
        ))}
      </div>
      {report.findings.length > 0 ? (
        <div className="max-h-64 divide-y overflow-y-auto">
          {report.findings.slice(0, 12).map((f) => (
            <div key={f.id} className="flex items-start gap-2.5 px-4 py-2.5">
              <span className={clsx("mt-1 h-1.5 w-1.5 shrink-0 rounded-full", DOT[f.severity] ?? "bg-faint")} />
              <div>
                <div className="text-xs text-ink">{f.title}</div>
                <div className="text-2xs leading-relaxed text-muted">{f.detail}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="px-4 py-6 text-center text-2xs text-muted">No issues found. The data is clean.</div>
      )}
    </Card>
  );
}

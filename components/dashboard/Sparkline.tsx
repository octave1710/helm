/** Dependency-free sparkline. Scales a number series into a small SVG polyline. */

export function Sparkline({
  data,
  stroke = "var(--accent)",
  className,
}: {
  data: number[];
  stroke?: string;
  className?: string;
}) {
  const clean = data.filter((n) => Number.isFinite(n));
  if (clean.length < 2) return null;

  const width = 120;
  const height = 32;
  const pad = 2;
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const span = max - min || 1;

  const points = clean
    .map((value, i) => {
      const x = pad + (i / (clean.length - 1)) * (width - 2 * pad);
      const y = height - pad - ((value - min) / span) * (height - 2 * pad);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

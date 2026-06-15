/**
 * Atmospheric background layers: faint grid, a lime radial glow, and a grain
 * overlay. Pure CSS and one inline SVG, no runtime cost. Drop inside a relative
 * container with content layered above via z-index.
 */

export function Backdrop({
  glow = "top",
  grid = true,
}: {
  glow?: "top" | "center" | "none";
  grid?: boolean;
}) {
  const glowStyle =
    glow === "none"
      ? undefined
      : {
          background:
            glow === "center"
              ? "radial-gradient(60% 50% at 50% 40%, rgba(163,230,53,0.10), transparent 70%)"
              : "radial-gradient(50% 40% at 70% -10%, rgba(163,230,53,0.12), transparent 70%)",
        };

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {grid ? <div className="grid-bg absolute inset-0 opacity-[0.35] mask-fade-b" /> : null}
      {glow !== "none" ? <div className="absolute inset-0" style={glowStyle} /> : null}
      <svg className="absolute inset-0 h-full w-full opacity-[0.035]">
        <filter id="helm-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#helm-grain)" />
      </svg>
    </div>
  );
}

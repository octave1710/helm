import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line/70">
      <Container className="flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <Logo className="h-6 w-6" />
          <span className="font-display text-sm font-semibold text-ink">Helm</span>
          <span className="text-2xs text-faint">Marketing performance intelligence</span>
        </div>
        <div className="flex items-center gap-6 text-xs text-muted">
          <Link href="/demo" className="transition-colors hover:text-ink">Demo</Link>
          <Link href="/explore" className="transition-colors hover:text-ink">Data</Link>
          <Link href="/try" className="transition-colors hover:text-ink">Try your data</Link>
        </div>
        <span className="text-2xs text-faint">Built by Octave Alliot-Herbin</span>
      </Container>
    </footer>
  );
}

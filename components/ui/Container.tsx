import type { ReactNode } from "react";
import clsx from "clsx";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={clsx("mx-auto w-full max-w-shell px-4 sm:px-6 lg:px-8", className)}>{children}</div>;
}

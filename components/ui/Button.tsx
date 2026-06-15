import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";

type Variant = "primary" | "outline" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-bg hover:bg-accent-bright shadow-glow",
  outline: "border border-line-strong text-ink hover:border-accent hover:text-accent",
  ghost: "text-muted hover:text-ink",
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none";

type CommonProps = { variant?: Variant; className?: string; children: ReactNode };

type LinkProps = CommonProps & { href: string };
type ButtonProps = CommonProps & {
  href?: undefined;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
};

export function Button(props: LinkProps | ButtonProps) {
  const { variant = "primary", className, children } = props;
  const cls = clsx(base, VARIANTS[variant], className);

  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={cls}>
        {children}
      </Link>
    );
  }

  const { onClick, type = "button", disabled } = props as ButtonProps;
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={cls}>
      {children}
    </button>
  );
}

import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "danger" | "ghost" | "outline" | "amber" | "subtle";
type Size = "sm" | "md";

const variantClass: Record<Variant, string> = {
  primary:
    "bg-[var(--color-crown-blue)] text-white hover:bg-[var(--color-crown-blue-700)] disabled:opacity-50",
  danger:
    "bg-[var(--color-crown-red)] text-white hover:bg-[var(--color-crown-red-700)] disabled:opacity-50",
  amber:
    "bg-[var(--color-status-amber)] text-white hover:brightness-95 disabled:opacity-50",
  outline:
    "border border-[var(--color-border-strong)] text-[var(--color-body)] hover:bg-[var(--color-page)] disabled:opacity-50",
  ghost:
    "text-[var(--color-body)] hover:bg-slate-100 disabled:opacity-50",
  subtle:
    "bg-slate-100 text-[var(--color-body)] hover:bg-slate-200 disabled:opacity-50",
};

const sizeClass: Record<Size, string> = {
  sm: "px-2.5 py-1 text-xs rounded",
  md: "px-3.5 py-2 text-sm rounded-md",
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  leadingIcon,
  className = "",
  ...rest
}: {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  leadingIcon?: ReactNode;
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center gap-1.5 font-medium transition disabled:cursor-not-allowed ${variantClass[variant]} ${sizeClass[size]} ${className}`}
    >
      {leadingIcon}
      {children}
    </button>
  );
}

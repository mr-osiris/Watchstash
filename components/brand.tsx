import { Fragment } from "react";

type BrandProps = {
  on?: "brand" | "paper";
  className?: string;
};

/**
 * The "Watchstash" wordmark:
 * - on="brand": "Watch" in --brand-ink (white) + "stash" in --accent (tangerine)
 * - on="paper": "Watch" in --ink + "stash" in --brand-text (cobalt)
 */
export function Brand({ on = "brand", className = "" }: BrandProps) {
  if (on === "brand") {
    return (
      <span className={`inline-flex items-baseline ${className}`}>
        <span className="text-[var(--brand-ink,#FFFFFF)]">Watch</span>
        <span className="text-[var(--accent,#FF9F45)]">stash</span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-baseline ${className}`}>
      <span className="text-[var(--ink,#0C1233)]">Watch</span>
      <span className="text-[var(--brand-text,#2F4BFF)]">stash</span>
    </span>
  );
}

/**
 * Renders prose with every "Watchstash" mention styled so "stash" is brand-text.
 * Leaves all surrounding text untouched.
 */
export function withBrand(text: string) {
  const parts = text.split("Watchstash");
  return parts.map((part, i) => (
    <Fragment key={i}>
      {part}
      {i < parts.length - 1 && <Brand on="paper" />}
    </Fragment>
  ));
}

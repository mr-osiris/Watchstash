import { Fragment } from "react";

/** The "Watchstash" wordmark with "stash" in red. */
export function Brand() {
  return (
    <>
      Watch<span className="text-red-600">stash</span>
    </>
  );
}

/**
 * Renders prose with every "Watchstash" mention styled so "stash" is red.
 * Leaves all surrounding text untouched.
 */
export function withBrand(text: string) {
  const parts = text.split("Watchstash");
  return parts.map((part, i) => (
    <Fragment key={i}>
      {part}
      {i < parts.length - 1 && <Brand />}
    </Fragment>
  ));
}

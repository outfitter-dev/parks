"use client";

import { modes } from "./model";
import { scopeIds } from "./use-inspector";

/**
 * Invisible elements that probes are placed in, one per scope and mode.
 * Each carries the scope's CSS, its mode class and the brand tone, so a probe
 * inherits exactly what a Button in that preview would.
 */
export function MeasureScopes() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none invisible fixed top-0 left-0 size-0 overflow-hidden"
    >
      {scopeIds.flatMap((id) =>
        modes.map((mode) => (
          <div
            key={`${id}-${mode}`}
            className={`${mode} bg-background`}
            data-inspector-scope={`${id}-${mode}`}
            data-inspector-measure={`${id}-${mode}`}
          />
        ))
      )}
    </div>
  );
}

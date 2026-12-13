import type { ContrastResult } from "../rules/contrast.js";

type Exception = { pair: string; minimum: number; reason: string };

function isException(value: unknown): value is Exception {
  return (
    typeof value === "object" &&
    value !== null &&
    Object.keys(value).length === 3 &&
    "pair" in value &&
    typeof value.pair === "string" &&
    "minimum" in value &&
    typeof value.minimum === "number" &&
    value.minimum > 1 &&
    "reason" in value &&
    typeof value.reason === "string" &&
    value.reason.trim().length > 0
  );
}

function pairName(result: ContrastResult) {
  const { mode, tone, text, surface, base } = result;
  return [mode, tone, text, "on", surface, base && `over ${base}`]
    .filter(Boolean)
    .join(" ");
}

// Keep the measured result intact. An exception changes the gate, never the score.
export function contrastReport(
  results: readonly ContrastResult[],
  input: unknown
) {
  if (!Array.isArray(input) || !input.every(isException)) {
    throw new Error(
      "Expected an array of { pair, minimum (> 1), reason } exceptions."
    );
  }
  const approved = new Map<string, Exception>();
  for (const entry of input) {
    const match = results.find((result) => pairName(result) === entry.pair);
    if (
      !match ||
      match.ok ||
      approved.has(entry.pair) ||
      entry.minimum >= match.minimum
    ) {
      throw new Error(
        `Unknown, obsolete, duplicate or invalid exception: ${entry.pair}`
      );
    }
    approved.set(entry.pair, entry);
  }

  const failures: string[] = [];
  const exceptions: string[] = [];
  for (const result of results) {
    if (result.ok) {
      continue;
    }
    const pair = pairName(result);
    const entry = approved.get(pair);
    const minimum = entry?.minimum ?? result.minimum;
    const detail = `${pair}: ${result.ratio.toFixed(3)} (needs ${minimum})`;
    if (result.invalid !== undefined) {
      failures.push(`${pair}: ${result.invalid}`);
    } else if (entry && result.ratio >= minimum) {
      exceptions.push(`${detail} — ${entry.reason}`);
    } else {
      failures.push(detail);
    }
  }
  return { failures, exceptions };
}

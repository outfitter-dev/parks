"use client";

import { Badge } from "@outfitter/parks/components/badge";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@outfitter/parks/components/item";
import { traceToken } from "@outfitter/parks/rules/tokens";
import type { TokenGraph, TokenTrace } from "@outfitter/parks/rules/tokens";

import { agree } from "./measure";
import { modes } from "./model";
import type { Edits } from "./model";
import { ColorValue, KindBadge } from "./swatch";
import type { ValueKind } from "./swatch";
import { inspectorTone } from "./use-measurements";
import type { Readings } from "./use-measurements";

export type Row = { node: TokenTrace; depth: number; repeat: boolean };

/** Depth-first rows; a property met again is listed once and referred back. */
export function traceRows(trace: TokenTrace): Row[] {
  const rows: Row[] = [];
  const shown = new Set<string>();
  const visit = (node: TokenTrace, depth: number) => {
    const repeat = shown.has(node.name);
    rows.push({ node, depth, repeat });
    shown.add(node.name);
    if (!repeat) {
      for (const ref of node.refs) {
        visit(ref, depth + 1);
      }
    }
  };
  visit(trace, 0);
  return rows;
}

export function traceFor(graph: TokenGraph, token: string): TokenTrace {
  return traceToken(graph, token, { mode: "light", tone: inspectorTone });
}

export function kindOf(node: TokenTrace, edits: Edits): ValueKind {
  if (node.name in edits) {
    return "override";
  }
  if (node.seed) {
    return "seed";
  }
  if (node.definition?.source.endsWith("palette.css")) {
    return "palette";
  }
  return "derived";
}

export type Agreement = "agree" | "differ" | "none";

export function agreementOf(
  name: string,
  readings: Readings,
  traced: Readings
): Agreement {
  let compared = false;
  for (const mode of modes) {
    const browser = readings[`edit-${mode}`]?.[name];
    const trace = traced[`edit-${mode}`]?.[name];
    if (!browser || !trace) {
      continue;
    }
    compared = true;
    if (!agree(browser, trace)) {
      return "differ";
    }
  }
  return compared ? "agree" : "none";
}

function AgreementBadge({ value }: { value: Agreement }) {
  if (value === "none") {
    return null;
  }
  return value === "agree" ? (
    <Badge tone="success" size="sm">
      trace = browser
    </Badge>
  ) : (
    <Badge tone="destructive" variant="solid" size="sm">
      trace ≠ browser
    </Badge>
  );
}

export function TraceView({
  graph,
  token,
  edits,
  readings,
  traced,
  changed,
  label,
}: {
  graph: TokenGraph;
  token: string;
  edits: Edits;
  readings: Readings;
  traced: Readings;
  changed: ReadonlySet<string>;
  label: string;
}) {
  const rows = traceRows(traceFor(graph, token));
  return (
    <ItemGroup variant="list" render={<ol aria-label={label} />}>
      {rows.map(({ node, depth, repeat }, index) => {
        const definition = node.definition;
        const agreement = repeat
          ? "none"
          : agreementOf(node.name, readings, traced);
        return (
          <Item
            key={`${node.name}-${index}`}
            render={<li />}
            size="sm"
            data-trace-row=""
            data-token={node.name}
            data-agree={agreement}
            data-changed={changed.has(node.name) ? "" : undefined}
            style={{ paddingInlineStart: `${Math.min(depth, 6) * 0.75}rem` }}
          >
            <ItemContent className="gap-1.5">
              <ItemTitle className="flex-wrap font-mono text-xs">
                <span className="wrap-anywhere">{node.name}</span>
                <KindBadge kind={kindOf(node, edits)} />
                {changed.has(node.name) ? (
                  <Badge tone="warning" variant="solid" size="sm">
                    changed
                  </Badge>
                ) : null}
                <AgreementBadge value={agreement} />
              </ItemTitle>
              {repeat ? (
                <ItemDescription>Traced above.</ItemDescription>
              ) : (
                <>
                  <ItemDescription className="font-mono text-xs wrap-anywhere">
                    {definition
                      ? `${definition.source}:${definition.line} · ${definition.scope}`
                      : "Not set. The reader falls back to its default."}
                  </ItemDescription>
                  {definition ? (
                    <code className="text-foreground block font-mono text-xs wrap-anywhere">
                      {definition.value}
                    </code>
                  ) : null}
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {modes.map((mode) => (
                      <ColorValue
                        key={mode}
                        mode={mode}
                        color={readings[`edit-${mode}`]?.[node.name]}
                      />
                    ))}
                  </div>
                </>
              )}
            </ItemContent>
          </Item>
        );
      })}
    </ItemGroup>
  );
}

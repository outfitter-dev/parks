"use client";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@outfitter/parks/components/tabs";
import type { TokenGraph } from "@outfitter/parks/rules/tokens";

import type { Edits } from "./model";
import { agreementOf, traceFor, traceRows, TraceView } from "./trace-view";
import { traceTargets } from "./use-inspector";
import type { Readings } from "./use-measurements";

export function TraceTabs({
  graph,
  edits,
  readings,
  traced,
  changed,
}: {
  graph: TokenGraph;
  edits: Edits;
  readings: Readings;
  traced: Readings;
  changed: ReadonlySet<string>;
}) {
  const verdicts = traceTargets.flatMap((target) =>
    traceRows(traceFor(graph, target.token))
      .filter((row) => !row.repeat)
      .map((row) => agreementOf(row.node.name, readings, traced))
  );
  const differ = verdicts.filter((verdict) => verdict === "differ").length;
  const checked = verdicts.filter((verdict) => verdict !== "none").length;
  return (
    <div className="grid grid-cols-1 gap-3">
      <p className="text-sm" data-trace-summary={differ ? "differ" : "agree"}>
        {differ
          ? `${differ} of ${checked} measured rows disagree with the browser. They are marked below.`
          : `All ${checked} measured rows agree with the browser, in light and dark.`}
      </p>
      <Tabs defaultValue={traceTargets[0].token}>
        <TabsList size="sm" className="max-w-full overflow-x-auto">
          {traceTargets.map((target) => (
            <TabsTrigger key={target.token} value={target.token}>
              {target.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {traceTargets.map((target) => (
          <TabsContent key={target.token} value={target.token}>
            <TraceView
              graph={graph}
              token={target.token}
              edits={edits}
              readings={readings}
              traced={traced}
              changed={changed}
              label={`${target.label} trace for ${target.token}`}
            />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

"use client";

import { Button } from "@outfitter/parks/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@outfitter/parks/components/card";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@outfitter/parks/components/toggle-group";
import type { PresetId } from "@outfitter/parks/lib/theme";
import type { ReactNode } from "react";

import { Affected } from "./affected";
import { BlendLab } from "./blend-lab-view";
import { Blends } from "./blends";
import { Compare } from "./compare";
import { ContrastNotes } from "./contrast-notes";
import { ExportView } from "./export-view";
import { ForegroundView } from "./foreground-view";
import { MeasureScopes } from "./measure-scopes";
import { defaultPreset, modes, presetIds, presetLabel } from "./model";
import type { InspectorData } from "./model";
import { ScopePanel } from "./preview";
import { ScreenFills } from "./screen-fills";
import { SeedEditor } from "./seed-editor";
import { StatesView } from "./states-view";
import { TraceTabs } from "./trace-tabs";
import { useInspector } from "./use-inspector";

function Panel({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card
      data-inspector-panel={id}
      aria-labelledby={`${id}-title`}
      render={<section />}
    >
      <CardHeader>
        <CardTitle id={`${id}-title`} render={<h2 />}>
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="min-w-0">{children}</CardContent>
    </Card>
  );
}

export function InspectorApp({ data }: { data: InspectorData }) {
  const inspector = useInspector(data);
  const { graphs, readings, edits } = inspector;
  return (
    <div className="grid grid-cols-1 gap-6" data-inspector="">
      <style>{inspector.css}</style>
      <MeasureScopes />
      <div className="flex flex-wrap items-center gap-3">
        <span id="inspector-preset" className="text-sm font-medium">
          Preset
        </span>
        <ToggleGroup
          aria-labelledby="inspector-preset"
          size="sm"
          deselectable={false}
          value={[inspector.preset]}
          onValueChange={([next]) => {
            const picked = presetIds.find((id: PresetId) => id === next);
            if (picked) {
              inspector.setPreset(picked);
            }
          }}
        >
          {presetIds.map((id) => (
            <ToggleGroupItem key={id} value={id}>
              {presetLabel(id)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        data-inspector-hero=""
      >
        {modes.map((mode) => (
          <ScopePanel
            key={mode}
            scope="edit"
            mode={mode}
            title={`Solid brand Button, ${mode}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                tone="brand"
                ref={mode === "light" ? inspector.live : undefined}
                data-inspector-live={mode}
              >
                Continue
              </Button>
              <Button type="button" tone="brand" aria-invalid="true">
                Invalid
              </Button>
              <Button
                type="button"
                tone="brand"
                disabled
                ref={mode === "light" ? inspector.disabled : undefined}
              >
                Disabled
              </Button>
            </div>
          </ScopePanel>
        ))}
      </div>
      <Panel
        id="labels"
        title="Button label contrast"
        description="Auto uses the shipped 95% Screen ink. Light and Dark keep a fixed normal-blend label and adjust the fill along the palette only when needed for 4.5:1 contrast."
      >
        <ForegroundView graph={graphs.base} />
      </Panel>
      <Panel
        id="blend-lab"
        title="Button blend lab"
        description="Compare ink treatments on the same solid brand fill. See how far the background has to move to keep both states readable."
      >
        <BlendLab graph={graphs.base} readings={readings} />
      </Panel>
      <Panel
        id="screen-fills"
        title="Lightness or black mix?"
        description="Screen at 95% with light theme ink. Each method stops at the first 1% step that reaches 4.5:1 at rest and on hover."
      >
        <ScreenFills graph={graphs.base} readings={readings} />
      </Panel>
      <Panel
        id="trace"
        title="Why is it this colour?"
        description="Each row is one declaration with its file and line, from the class down to the seeds. Every row is also measured twice: once as the browser resolves the role, once with the trace inlined to literal values."
      >
        <TraceTabs
          graph={graphs.edit}
          edits={edits}
          readings={readings}
          traced={inspector.traced}
          changed={inspector.changed}
        />
      </Panel>
      <Panel
        id="states"
        title="States"
        description="Classes come from the live Button. Hover, focus and invalid cannot be forced from script, so each state's colours come from a probe painted with that state's role in the same tone and theme scope."
      >
        <div className="grid grid-cols-1 gap-4">
          <StatesView states={inspector.states} cells={inspector.cells} />
          <ContrastNotes
            cells={inspector.cells}
            graph={graphs.edit}
            edits={edits}
          />
        </div>
      </Panel>
      <Panel
        id="edit"
        title="Edit a seed"
        description="Changes apply only inside this page's previews. Try a PARK-105 brand case, or type any CSS colour."
      >
        <div className="grid grid-cols-1 gap-6">
          <SeedEditor
            edits={edits}
            presetSeeds={graphs.presetSeeds}
            editedSeeds={graphs.editedSeeds}
            onChange={inspector.setEdit}
            onReplace={inspector.replaceEdits}
            revision={inspector.revision}
          />
          <Affected
            graph={graphs.edit}
            catalog={data.catalog}
            changedSeeds={inspector.changedSeeds}
            readings={readings}
          />
        </div>
      </Panel>
      <Panel
        id="compare"
        title="Compare"
        description="Light and dark side by side, against the shipped preset or the other preset."
      >
        <Compare
          value={inspector.compareWith}
          onValueChange={inspector.setCompareWith}
          readings={readings}
          presetName={presetLabel(inspector.preset)}
          otherName={presetLabel(inspector.other)}
        />
      </Panel>
      <Panel
        id="export"
        title="Export"
        description="The smallest override set: only the seeds that differ from the preset."
      >
        <ExportView
          css={graphs.exported}
          overrides={graphs.exportedSeeds.length}
          presetName={presetLabel(inspector.preset)}
          fromPreset={inspector.preset !== defaultPreset}
          rows={inspector.trip}
          readings={readings}
        />
      </Panel>
      <Panel
        id="blends"
        title="Gradients and blends"
        description="A label over a backdrop that changes along its width."
      >
        <Blends readings={readings} />
      </Panel>
    </div>
  );
}

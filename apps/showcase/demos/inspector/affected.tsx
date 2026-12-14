"use client";

import { Badge } from "@outfitter/parks/components/badge";
import { GroupLabel } from "@outfitter/parks/components/group-label";
import {
  Item,
  ItemContent,
  ItemGroup,
  ItemMeta,
  ItemTitle,
} from "@outfitter/parks/components/item";
import { componentsAffectedBy } from "@outfitter/parks/rules/catalog";
import type { CatalogEntry } from "@outfitter/parks/rules/catalog";
import { definitionFor, dependentsOf } from "@outfitter/parks/rules/tokens";
import type { TokenGraph } from "@outfitter/parks/rules/tokens";

import { agree } from "./measure";
import { modes } from "./model";
import { ComponentSample, ScopePanel } from "./preview";
import { Swatch } from "./swatch";
import type { Readings } from "./use-measurements";

/**
 * Properties that a `--color-*` utility alias reads: the colour roles
 * components can name. Intermediate steps such as --brand-hover-compare
 * only feed other properties, so they stay in the trace but not in lists of
 * roles that moved.
 */
function publicRoles(graph: TokenGraph): Set<string> {
  const roles = new Set<string>();
  for (const [name, definitions] of graph.definitions) {
    if (!name.startsWith("--color-")) {
      continue;
    }
    for (const definition of definitions) {
      if (definition.scope === "@theme inline") {
        for (const ref of definition.refs) {
          roles.add(ref);
        }
      }
    }
  }
  return roles;
}

/** Colour roles a set of seeds reaches (Tailwind's inlined aliases left out). */
export function reachedRoles(
  graph: TokenGraph,
  seeds: readonly string[]
): string[] {
  const roles = publicRoles(graph);
  const names = new Set<string>();
  for (const seed of seeds) {
    names.add(seed);
    for (const name of dependentsOf(graph, seed)) {
      const scope = definitionFor(graph, name, { mode: "light" })?.scope ?? "";
      if (scope !== "@theme inline" && roles.has(name)) {
        names.add(name);
      }
    }
  }
  return [...names].toSorted();
}

export function movedRoles(
  names: readonly string[],
  readings: Readings,
  from: string,
  to: string
) {
  return names.filter((name) =>
    modes.some((mode) => {
      const before = readings[`${from}-${mode}`]?.[name];
      const after = readings[`${to}-${mode}`]?.[name];
      return Boolean(before && after && !agree(before, after));
    })
  );
}

export function Affected({
  graph,
  catalog,
  changedSeeds,
  readings,
}: {
  graph: TokenGraph;
  catalog: readonly CatalogEntry[];
  changedSeeds: readonly string[];
  readings: Readings;
}) {
  const roles = reachedRoles(graph, changedSeeds);
  const moved = new Set(movedRoles(roles, readings, "base", "edit"));
  const components = [
    ...new Set(
      changedSeeds.flatMap((seed) =>
        componentsAffectedBy(catalog, graph, seed).map((entry) => entry.name)
      )
    ),
  ].toSorted();
  const colourRoles = roles.filter((name) =>
    modes.some((mode) => readings[`edit-${mode}`]?.[name])
  );
  const shown = [...colourRoles].toSorted(
    (a, b) => Number(moved.has(b)) - Number(moved.has(a))
  );
  return (
    <div className="grid grid-cols-1 gap-5" data-affected="">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {modes.map((mode) => (
          <ScopePanel
            key={mode}
            scope="edit"
            mode={mode}
            title={`Edited, ${mode}`}
          >
            <ComponentSample id={`edited ${mode}`} />
          </ScopePanel>
        ))}
      </div>
      <p role="status" className="text-sm">
        {changedSeeds.length === 0
          ? "No seeds changed. Edit one above to see what it reaches."
          : `${changedSeeds.length} changed ${changedSeeds.length === 1 ? "seed reaches" : "seeds reach"} ${roles.length} properties and ${components.length} components; ${moved.size} colours moved.`}
      </p>
      {components.length ? (
        <section
          aria-labelledby="affected-components"
          className="grid grid-cols-1 gap-2"
        >
          <GroupLabel id="affected-components">
            Components that read these seeds
          </GroupLabel>
          <ul
            className="flex flex-wrap gap-1.5"
            aria-labelledby="affected-components"
          >
            {components.map((name) => (
              <li key={name}>
                <Badge variant="outline" mono data-affected-component={name}>
                  {name}
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {shown.length ? (
        <section
          aria-labelledby="affected-roles"
          className="grid grid-cols-1 gap-2"
        >
          <GroupLabel id="affected-roles">
            Colour roles, before and after
          </GroupLabel>
          <ItemGroup
            variant="list"
            render={<ul aria-labelledby="affected-roles" />}
          >
            {shown.map((name) => (
              <Item
                key={name}
                render={<li />}
                size="xs"
                data-affected-role={name}
                data-moved={moved.has(name) ? "" : undefined}
              >
                <ItemContent>
                  <ItemTitle className="font-mono text-xs wrap-anywhere">
                    {name}
                    {moved.has(name) ? (
                      <Badge tone="warning" variant="solid" size="sm">
                        moved
                      </Badge>
                    ) : null}
                  </ItemTitle>
                </ItemContent>
                <ItemMeta className="flex items-center gap-1">
                  {modes.map((mode) => (
                    <span
                      key={mode}
                      className="inline-flex items-center gap-0.5"
                    >
                      <Swatch
                        color={readings[`base-${mode}`]?.[name]}
                        label={`before, ${mode}`}
                      />
                      <Swatch
                        color={readings[`edit-${mode}`]?.[name]}
                        label={`after, ${mode}`}
                      />
                    </span>
                  ))}
                </ItemMeta>
              </Item>
            ))}
          </ItemGroup>
          <p className="text-muted-foreground text-xs">
            Each pair is before and after, light then dark.
          </p>
        </section>
      ) : null}
    </div>
  );
}

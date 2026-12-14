/**
 * The Parks token graph, read from the shipped stylesheets.
 *
 * Every custom property a stylesheet declares becomes a definition with the
 * rule it sits in (its scope) and the properties its value reads through
 * `var()`. A theme sets seeds; globals.css derives roles from them; tones and
 * utilities read the roles. `traceToken` follows one property back to the
 * seeds it depends on, and `dependentsOf` follows it forward to everything
 * that would move if it changed.
 *
 * The graph is structural. It does not compute colours: light-dark(),
 * color-mix() and relative colours resolve in a browser, so pair a trace
 * with the computed values a page reports.
 *
 * Experimental: the shape may change between minor releases.
 *
 * @example
 * const graph = parseTokenGraph([
 *   { name: "globals.css", text: globalsCss },
 *   { name: "theme.css", text: themeCss, theme: true },
 * ]);
 * traceToken(graph, "--tone", { mode: "dark", tone: "brand" });
 */

type TokenSource = {
  /** A label for the file, used in definitions. */
  name: string;
  text: string;
  /** True for a theme file: the properties it sets are the seeds. */
  theme?: boolean;
};

type TokenDefinition = {
  name: string;
  value: string;
  /** Custom properties the value reads, in order, fallbacks included. */
  refs: string[];
  /** The selector or at-rule the declaration sits in. */
  scope: string;
  source: string;
  line: number;
  /** Declaration order across all sources. Later wins among equals. */
  order: number;
};

type Utility = {
  name: string;
  /** Classes the utility applies with @apply. */
  applies: string[];
  /** Custom properties the utility reads or sets. */
  refs: string[];
  source: string;
  line: number;
};

type TokenGraph = {
  definitions: ReadonlyMap<string, readonly TokenDefinition[]>;
  /** Property → the properties whose values read it. */
  readers: ReadonlyMap<string, ReadonlySet<string>>;
  utilities: ReadonlyMap<string, Utility>;
  seeds: ReadonlySet<string>;
};

type TraceContext = {
  mode?: "light" | "dark";
  /** The tone an element sets with data-tone. */
  tone?: string;
};

type TokenTrace = {
  name: string;
  /** Missing when no shipped stylesheet declares the property. */
  definition?: TokenDefinition;
  seed: boolean;
  /** True when the property was already on the path above (a cycle). */
  cycle?: boolean;
  refs: TokenTrace[];
};

const varRef = /var\(\s*(--[\w-]+)/gu;

function refsOf(value: string): string[] {
  return [...value.matchAll(varRef)].flatMap((match) =>
    match[1] === undefined ? [] : [match[1]]
  );
}

function stripComments(text: string): string {
  // Keep newlines so line numbers survive.
  return text.replaceAll(/\/\*[\s\S]*?\*\//gu, (comment) =>
    comment.replaceAll(/[^\n]/gu, " ")
  );
}

function lineAt(text: string, index: number): number {
  let line = 1;
  for (let at = 0; at < index; at += 1) {
    if (text.charCodeAt(at) === 10) {
      line += 1;
    }
  }
  return line;
}

function normalise(value: string): string {
  return value.replaceAll(/\s+/gu, " ").trim();
}

type Statement = {
  text: string;
  start: number;
  scope: string;
  /** The nearest enclosing `@utility`, however deeply the rule is nested. */
  utility: string | undefined;
};

/**
 * Split CSS into declarations and the innermost rule each sits in. Values
 * may span lines and contain nested parentheses; only a semicolon at depth 0
 * ends one.
 */
function statements(text: string): Statement[] {
  const found: Statement[] = [];
  const scopes: string[] = [];
  let start = 0;
  let depth = 0;
  for (let at = 0; at < text.length; at += 1) {
    const char = text[at];
    if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      depth = Math.max(0, depth - 1);
    } else if (depth > 0) {
      continue;
    } else if (char === "{") {
      scopes.push(normalise(text.slice(start, at)));
      start = at + 1;
    } else if (char === "}" || char === ";") {
      const body = text.slice(start, at);
      // Keyframe stops are animation steps, not definitions.
      const animated = scopes.some((scope) => scope.startsWith("@keyframes"));
      if (body.trim() !== "" && !animated) {
        found.push({
          text: body,
          start,
          scope: scopes.at(-1) ?? "",
          // A rule nested inside a utility still belongs to that utility.
          utility: scopes
            .map(utilityName)
            .toReversed()
            .find((name) => name !== undefined),
        });
      }
      if (char === "}") {
        scopes.pop();
      }
      start = at + 1;
    }
  }
  return found;
}

function utilityName(scope: string): string | undefined {
  // A functional utility keeps its trailing `*`: `scroll-fade-*`.
  return /^@utility\s+([\w-]+\*?)/u.exec(scope)?.[1];
}

function addTo<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) {
    list.push(value);
  } else {
    map.set(key, [value]);
  }
}

function parseTokenGraph(sources: readonly TokenSource[]): TokenGraph {
  const definitions = new Map<string, TokenDefinition[]>();
  const utilities = new Map<string, Utility>();
  const seeds = new Set<string>();
  let order = 0;

  for (const source of sources) {
    const text = stripComments(source.text);
    for (const statement of statements(text)) {
      const leading = statement.text.length - statement.text.trimStart().length;
      const line = lineAt(text, statement.start + leading);
      const body = statement.text.trim();
      const { utility } = statement;
      if (utility !== undefined && !utilities.has(utility)) {
        utilities.set(utility, {
          name: utility,
          applies: [],
          refs: [],
          source: source.name,
          line,
        });
      }
      const owner = utility === undefined ? undefined : utilities.get(utility);
      if (body.startsWith("@apply")) {
        owner?.applies.push(...body.slice(6).trim().split(/\s+/u));
        continue;
      }
      const declaration = /^(--[\w-]+)\s*:([\s\S]*)$/u.exec(body);
      if (declaration?.[1] === undefined || declaration[2] === undefined) {
        if (owner) {
          owner.refs.push(...refsOf(body));
        }
        continue;
      }
      const name = declaration[1];
      const value = normalise(declaration[2]);
      if (owner) {
        owner.refs.push(name, ...refsOf(value));
        continue;
      }
      if (value === "initial" && name.endsWith("*")) {
        continue;
      }
      addTo(definitions, name, {
        name,
        value,
        refs: refsOf(value),
        scope: statement.scope,
        source: source.name,
        line,
        order: order++,
      });
      if (source.theme) {
        seeds.add(name);
      }
    }
  }

  const readers = new Map<string, Set<string>>();
  for (const [name, list] of definitions) {
    for (const ref of list.flatMap((definition) => definition.refs)) {
      const set = readers.get(ref) ?? new Set<string>();
      set.add(name);
      readers.set(ref, set);
    }
  }
  for (const utility of utilities.values()) {
    utility.refs = [...new Set(utility.refs)];
  }
  return { definitions, readers, utilities, seeds };
}

function selectors(scope: string): string[] {
  return scope.split(",").map((part) => part.trim());
}

/** How strongly a scope applies in a context; undefined when it does not. */
function rank(scope: string, context: TraceContext): number | undefined {
  if (scope.startsWith("@theme")) {
    return 0;
  }
  let best: number | undefined;
  for (const selector of selectors(scope)) {
    const tone = /^\[data-tone="([\w-]+)"\]$/u.exec(selector)?.[1];
    let score: number | undefined;
    if (tone !== undefined) {
      score = tone === context.tone ? 3 : undefined;
    } else if (selector === "[data-tone]" && context.tone) {
      score = 3;
    } else if (selector === ":root") {
      score = 1;
    } else if (selector === ".light") {
      score = context.mode === "dark" ? undefined : 2;
    } else if (selector === ".dark") {
      score = context.mode === "dark" ? 2 : undefined;
    }
    if (score !== undefined) {
      best = Math.max(best ?? 0, score);
    }
  }
  return best;
}

/**
 * The definition that applies in a context: an element's own tone beats the
 * mode and root rules it inherits; among equals the later declaration wins.
 */
function definitionFor(
  graph: TokenGraph,
  name: string,
  context: TraceContext = {}
): TokenDefinition | undefined {
  let chosen: TokenDefinition | undefined;
  let chosenRank = -1;
  for (const definition of graph.definitions.get(name) ?? []) {
    const score = rank(definition.scope, context);
    if (score === undefined) {
      continue;
    }
    if (
      score > chosenRank ||
      (score === chosenRank &&
        chosen !== undefined &&
        definition.order > chosen.order)
    ) {
      chosen = definition;
      chosenRank = score;
    }
  }
  return chosen;
}

/** Follow a property back through the values it reads to the seeds. */
function traceToken(
  graph: TokenGraph,
  name: string,
  context: TraceContext = {},
  path: ReadonlySet<string> = new Set()
): TokenTrace {
  const seed = graph.seeds.has(name);
  if (path.has(name)) {
    return { name, seed, cycle: true, refs: [] };
  }
  const definition = definitionFor(graph, name, context);
  const next = new Set(path).add(name);
  return {
    name,
    definition,
    seed,
    refs: (definition?.refs ?? []).map((ref) =>
      traceToken(graph, ref, context, next)
    ),
  };
}

/** The seeds a trace reaches. */
function seedsOf(trace: TokenTrace): string[] {
  const found = new Set<string>();
  const visit = (node: TokenTrace) => {
    if (node.seed) {
      found.add(node.name);
    }
    node.refs.forEach(visit);
  };
  visit(trace);
  return [...found];
}

/** Every property that reads this one, directly or through others. */
function dependentsOf(graph: TokenGraph, name: string): string[] {
  const found = new Set<string>();
  const queue = [name];
  while (queue.length > 0) {
    const current = queue.shift() ?? "";
    for (const reader of graph.readers.get(current) ?? []) {
      if (!found.has(reader) && reader !== name) {
        found.add(reader);
        queue.push(reader);
      }
    }
  }
  return [...found].toSorted();
}

export { definitionFor, dependentsOf, parseTokenGraph, seedsOf, traceToken };
export type {
  TokenDefinition,
  TokenGraph,
  TokenSource,
  TokenTrace,
  TraceContext,
  Utility,
};

import { parse } from "@babel/parser";
import { traverseFast } from "@babel/types";
import type { Statement } from "@babel/types";

function statements(text: string) {
  return parse(text, {
    sourceType: "module",
    plugins: ["typescript", "jsx"],
  }).program.body;
}

/** Named value imports only. Several independent recipes can share a file. */
function imports(body: readonly Statement[]) {
  const bindings = new Map<string, { file: string; name: string }>();
  for (const node of body) {
    if (node.type !== "ImportDeclaration" || node.importKind === "type") {
      continue;
    }
    const file = node.source.value;
    if (!file.startsWith("#lib/") && !file.startsWith("#internal/")) {
      continue;
    }
    for (const spec of node.specifiers) {
      if (spec.type === "ImportSpecifier" && spec.importKind !== "type") {
        const name =
          spec.imported.type === "Identifier"
            ? spec.imported.name
            : spec.imported.value;
        bindings.set(spec.local.name, { file, name });
      }
    }
  }
  return bindings;
}

/** Index the class recipes without loading or executing any helper code. */
function recipes(text: string) {
  const body = statements(text);
  const values = new Map<string, { strings: string[]; refs: string[] }>();
  for (const statement of body) {
    const node =
      statement.type === "ExportNamedDeclaration"
        ? statement.declaration
        : statement;
    if (node?.type !== "VariableDeclaration" || node.kind !== "const") {
      continue;
    }
    for (const { id, init } of node.declarations) {
      if (id.type !== "Identifier" || !init) {
        continue;
      }
      const strings: string[] = [];
      const refs: string[] = [];
      traverseFast(init, (part) => {
        if (part.type === "StringLiteral") {
          strings.push(part.value);
        } else if (part.type === "TemplateElement") {
          strings.push(part.value.raw);
        } else if (part.type === "Identifier") {
          refs.push(part.name);
        }
      });
      values.set(id.name, { strings, refs });
    }
  }
  return { values, bindings: imports(body) };
}

/** Resolve shared constants such as segmentItem → controlPadding → labelEnds. */
export function catalogHelpers(sources: ReadonlyMap<string, string>) {
  const modules = new Map(
    [...sources].map(([file, text]) => [file, recipes(text)])
  );
  return (component: string) => {
    const direct = [...imports(statements(component)).values()];
    const seen = new Set<string>();
    const strings: string[] = [];
    function visit(file: string, name: string) {
      const key = `${file}/${name}`;
      const module = modules.get(file);
      if (!module || seen.has(key)) {
        return;
      }
      seen.add(key);
      const value = module.values.get(name);
      if (value) {
        strings.push(...value.strings);
        for (const ref of value.refs) {
          const binding = module.bindings.get(ref);
          visit(binding?.file ?? file, binding?.name ?? ref);
        }
      }
    }
    for (const { file, name } of direct) {
      visit(file, name);
    }
    // The public helper list names only modules callers can import.
    const names = direct.flatMap(({ file }) =>
      file.startsWith("#lib/") ? [file.slice(5)] : []
    );
    return { names: [...new Set(names)], strings };
  };
}

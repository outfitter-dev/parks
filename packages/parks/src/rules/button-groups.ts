import { parse, parseExpression } from "@babel/parser";
import type { ParserOptions } from "@babel/parser";
import { isJSXElement, isJSXIdentifier, traverseFast } from "@babel/types";

const options: ParserOptions = {
  plugins: ["jsx", "typescript"],
  sourceType: "unambiguous",
};

function parseSource(text: string) {
  try {
    return {
      node: parse(text, { ...options, errorRecovery: true }),
      offset: 0,
    };
  } catch {
    // checkSource also accepts adjacent JSX snippets without a module wrapper.
    try {
      return { node: parseExpression(`<>${text}</>`, options), offset: 2 };
    } catch {
      return null;
    }
  }
}

/** JSX element ranges keep strings, text and deeply nested props out of group scope. */
export function buttonGroups(text: string) {
  const groups: { start: number; end: number }[] = [];
  if (!text.includes("<ButtonGroup")) {
    return groups;
  }
  const parsed = parseSource(text);
  if (!parsed) {
    return groups;
  }
  traverseFast(parsed.node, (node) => {
    if (
      isJSXElement(node) &&
      isJSXIdentifier(node.openingElement.name, { name: "ButtonGroup" }) &&
      typeof node.start === "number" &&
      typeof node.end === "number"
    ) {
      groups.push({
        start: node.start - parsed.offset,
        end: node.end - parsed.offset,
      });
    }
  });
  return groups;
}

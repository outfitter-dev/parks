import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

export function packageSources(root: string): string[] {
  return files(join(root, "src")).filter((path) => /\.(tsx?|css)$/.test(path));
}

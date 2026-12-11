import { once } from "node:events";
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { Server } from "node:http";
import path from "node:path";

const exportDir = path.resolve(import.meta.dirname, "../apps/showcase/out");

const mime: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".json": "application/json",
};

function isInsideRoot(root: string, target: string): boolean {
  const rel = path.relative(root, target);
  return (
    rel !== ".." && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel)
  );
}

/**
 * Serves the static showcase build on an ephemeral localhost port when no
 * external URL argument is supplied, returning its base URL and close hook.
 */
export async function resolveShowcaseUrl(
  urlArg?: string,
  rootDir = exportDir
): Promise<{
  url: string;
  close: () => Promise<void>;
}> {
  if (urlArg) {
    return {
      url: urlArg.replace(/\/$/u, ""),
      close: () => Promise.resolve(),
    };
  }
  if (!existsSync(rootDir)) {
    throw new Error(
      `No showcase build at ${path.relative(process.cwd(), rootDir)}. Run: bun run build`
    );
  }
  const realExportDir = realpathSync(rootDir);
  const server: Server = createServer((request, response) => {
    let pathname: string;
    try {
      pathname = decodeURIComponent(
        new URL(request.url ?? "/", "http://127.0.0.1").pathname
      ).replace(/^\/+/u, "");
    } catch {
      response.writeHead(400).end();
      return;
    }
    const candidates = pathname
      ? [pathname, `${pathname}.html`, path.join(pathname, "index.html")]
      : ["index.html"];
    for (const candidate of candidates) {
      const file = path.resolve(realExportDir, candidate);
      if (!isInsideRoot(realExportDir, file) || !existsSync(file)) {
        continue;
      }
      try {
        const realFile = realpathSync(file);
        if (
          !isInsideRoot(realExportDir, realFile) ||
          !statSync(realFile).isFile()
        ) {
          continue;
        }
        const body = readFileSync(realFile);
        response
          .setHeader(
            "Content-Type",
            mime[path.extname(realFile)] ?? "application/octet-stream"
          )
          .end(body);
        return;
      } catch {
        // Directory or unreadable candidate; try next.
      }
    }
    response.writeHead(404).end();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const bound = server.address();
  if (!bound || typeof bound !== "object") {
    server.close();
    throw new Error("Failed to bind local showcase server");
  }
  return {
    url: `http://127.0.0.1:${bound.port}`,
    close: async () => {
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });
    },
  };
}

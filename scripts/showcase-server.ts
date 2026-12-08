import { once } from "node:events";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { Server } from "node:http";
import path from "node:path";

const exportDir = path.join(import.meta.dirname, "../apps/showcase/out");

const mime: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".json": "application/json",
};

/**
 * Serves the static showcase build on an ephemeral localhost port when no
 * external URL argument is supplied, returning its base URL and close hook.
 */
export async function resolveShowcaseUrl(urlArg?: string): Promise<{
  url: string;
  close: () => Promise<void>;
}> {
  if (urlArg) {
    return {
      url: urlArg.replace(/\/$/u, ""),
      close: () => Promise.resolve(),
    };
  }
  if (!existsSync(exportDir)) {
    throw new Error(
      `No showcase build at ${path.relative(process.cwd(), exportDir)}. Run: bun run build`
    );
  }
  const server: Server = createServer((request, response) => {
    const pathname = decodeURIComponent(
      new URL(request.url ?? "/", "http://127.0.0.1").pathname
    ).replace(/^\/+/u, "");
    const candidates = pathname
      ? [pathname, `${pathname}.html`, path.join(pathname, "index.html")]
      : ["index.html"];
    for (const candidate of candidates) {
      const file = path.join(exportDir, candidate);
      if (existsSync(file) && !file.endsWith(path.sep)) {
        try {
          const body = readFileSync(file);
          response
            .setHeader(
              "Content-Type",
              mime[path.extname(file)] ?? "application/octet-stream"
            )
            .end(body);
          return;
        } catch {
          // Directory or unreadable candidate; try next.
        }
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

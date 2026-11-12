import { createApp } from "./app";

const app = createApp();

const port = Number(process.env.PORT ?? 8787);

function isAddressInUse(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { code, message } = error as { code?: unknown; message?: unknown };
  return code === "EADDRINUSE" || (typeof message === "string" && message.includes("EADDRINUSE"));
}

let server: ReturnType<typeof Bun.serve>;

try {
  server = Bun.serve({
    port,
    fetch: app.fetch,
  });
} catch (error) {
  if (!isAddressInUse(error)) throw error;

  console.error(`[movesbook-api] port ${port} is already in use.`);
  console.error(
    "[movesbook-api] from the repo root, run `bun run dev:stop` to stop a stale MovesBook dev server.",
  );
  process.exit(1);
}

console.log(`[movesbook-api] listening on http://localhost:${server.port}`);

export default app;

import { createApp } from "./app";

const app = createApp();

const port = Number(process.env.PORT ?? 8787);

const server = Bun.serve({
  port,
  fetch: app.fetch,
});

console.log(`[movesbook-api] listening on http://localhost:${server.port}`);

export default app;

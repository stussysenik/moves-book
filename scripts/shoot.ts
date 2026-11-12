/**
 * Capture a screen from the exported web build.
 *
 * The app is a local-first single page app: the book lives in localStorage
 * under `movesbook.book`. The harness seeds a fixture book, serves the export
 * with a SPA fallback, emulates the requested viewport over the Chrome
 * DevTools Protocol and captures a PNG.
 *
 * `--window-size` is deliberately not used: Chrome clamps a desktop window to
 * its minimum width (500px), which misrepresents a 393pt phone. Device metrics
 * emulation is the only honest way to screenshot a phone width.
 *
 * Usage:
 *   bun scripts/shoot.ts --route / --mode light
 *   bun scripts/shoot.ts --route / --mode dark --width 320 --height 852
 */
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "apps", "mobile", "dist");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const DEBUG_PORT = 9341;

type Args = {
  route: string;
  mode: "light" | "dark";
  width: number;
  height: number;
  out: string;
  scale: number;
  seedMoves: number;
};

function parseArgs(argv: string[]): Args {
  const args: Args = {
    route: "/",
    mode: "light",
    width: 393,
    height: 852,
    out: "docs/remix/shots/after/home.png",
    scale: 2,
    seedMoves: 1,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key?.startsWith("--") || value === undefined) continue;
    if (key === "--route") args.route = value;
    else if (key === "--mode") args.mode = value === "dark" ? "dark" : "light";
    else if (key === "--width") args.width = Number(value);
    else if (key === "--height") args.height = Number(value);
    else if (key === "--out") args.out = value;
    else if (key === "--scale") args.scale = Number(value);
    else if (key === "--seed-moves") args.seedMoves = Number(value);
    index += 1;
  }
  return args;
}

/**
 * Seed presets: 0 = empty book (reference empty screens), 1 = one move,
 * 2 = rich book (three moves, a Top 32 plan with entries, an upcoming battle,
 * a rival, one session) for populated tabs.
 */
function fixtureBook(mode: "light" | "dark", seedMoves: number) {
  const now = new Date().toISOString();
  const iso = (offset: number) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return date.toISOString().slice(0, 10);
  };

  const moves = [
    {
      id: "move-1",
      name: "Baby Freeze",
      categoryId: "cat-toprock",
      origin: "foundation",
      parentId: null,
      direction: "clockwise",
      level: 72,
      difficulty: 2,
      attributes: {},
      videoUrl: null,
      notes: "",
      totalReps: 140,
      createdAt: now,
      updatedAt: now,
      lastTrainedAt: null,
      archived: false,
    },
    ...(seedMoves >= 2
      ? [
          {
            id: "move-2",
            name: "Six-step",
            categoryId: "cat-footwork",
            origin: "foundation",
            parentId: null,
            direction: "left",
            level: 44,
            difficulty: 2,
            attributes: {},
            videoUrl: null,
            notes: "",
            totalReps: 90,
            createdAt: now,
            updatedAt: now,
            lastTrainedAt: now,
            archived: false,
          },
          {
            id: "move-3",
            name: "Galaxy Glide",
            categoryId: "cat-footwork",
            origin: "creation",
            parentId: "move-2",
            direction: "right",
            level: 18,
            difficulty: 4,
            attributes: {},
            videoUrl: null,
            notes: "Born from the six-step exit.",
            totalReps: 30,
            createdAt: now,
            updatedAt: now,
            lastTrainedAt: null,
            archived: false,
          },
        ]
      : []),
  ];

  const rich = seedMoves >= 2;

  // 500-move fixture for the performance pass: deterministic names, mixed
  // levels and a sprinkling of sessions so the report has content.
  const heavyMoves =
    seedMoves >= 3
      ? Array.from({ length: 500 }, (_unused, index) => ({
          id: `gen-move-${index + 1}`,
          name: `Fixture Move ${index + 1}`,
          categoryId: index % 2 === 0 ? "cat-footwork" : "cat-toprock",
          origin: index % 3 === 0 ? "version" as const : "foundation" as const,
          parentId: null,
          direction: "none" as const,
          level: (index * 37) % 101,
          difficulty: (index % 5) + 1,
          attributes: {},
          videoUrl: null,
          notes: index % 7 === 0 ? `Fixture note ${index + 1}` : "",
          totalReps: index * 3,
          createdAt: now,
          updatedAt: now,
          lastTrainedAt: index % 5 === 0 ? iso(-(index % 30)) : null,
          archived: false,
        }))
      : [];
  const library = seedMoves >= 3 ? heavyMoves : moves;
  const librarySessions =
    seedMoves >= 3
      ? Array.from({ length: 14 }, (_unused, index) => ({
          id: `gen-session-${index + 1}`,
          kind: index % 4 === 0 ? "rest" as const : "training" as const,
          date: iso(-index * 2),
          createdAt: now,
          durationMin: 45 + ((index * 13) % 30),
          note: index % 3 === 0 ? `Fixture session ${index + 1}` : "",
          detail: { type: "plain" as const, felt: null, location: null, event: null, sessionName: null, restType: index % 4 === 0 ? "rest" : null, sleepHours: null, sleepQuality: null, sore: null },
          moveIds: [heavyMoves[index % heavyMoves.length]?.id ?? "gen-move-1"],
        }))
      : [];


  return {
    schemaVersion: 3,
    book: {
      profile: { displayName: "", birthDate: null, startedAt: "2026-11-01", locale: "en" },
      settings: {
        themeMode: mode,
        haptics: true,
        reminders: false,
        trustModeDefault: false,
        reduceMotion: null,
        onboarded: true,
      },
      categories: [
        { id: "cat-toprock", name: "Toprock", builtin: true, order: 0 },
        { id: "cat-footwork", name: "Footwork", builtin: true, order: 1 },
      ],
      moves: [
    ...(seedMoves >= 3 ? library : seedMoves > 0 ? moves : []),
  ],
      plans: rich
        ? [
            {
              id: "plan-1",
              name: "Top 32",
              rounds: [
                {
                  id: "round-1",
                  name: "Prelims",
                  entries: [
                    {
                      id: "entry-1",
                      items: [
                        { id: "item-1", moveId: "move-2", role: "flow", note: "" },
                        { id: "item-2", moveId: "move-1", role: "hit", note: "" },
                      ],
                    },
                  ],
                },
                {
                  id: "round-2",
                  name: "Top 32",
                  entries: [
                    {
                      id: "entry-2",
                      items: [{ id: "item-3", moveId: "move-3", role: "peak", note: "" }],
                    },
                  ],
                },
                { id: "round-3", name: "Top 16", entries: [] },
              ],
              updatedAt: now,
            },
          ]
        : [],
      battles: rich
        ? [
            {
              id: "battle-1",
              name: "Autumn Jam",
              date: iso(23),
              location: "Rotterdam",
              planId: "plan-1",
              tasks: [{ id: "battle-task-1", label: "Eight-count finisher", date: iso(7), done: false }],
            },
          ]
        : [],
      people: rich
        ? [
            {
              id: "person-1",
              name: "Mika",
              role: "rival",
              note: "Fast feet, weak toprock.",
              signatureMoveIds: [],
              gamePlan: "",
              createdAt: now,
            },
          ]
        : [],
      sessions:
        seedMoves >= 3
          ? librarySessions
          : rich
            ? [
                {
                  id: "session-1",
                  kind: "training",
                  date: iso(-2),
                  createdAt: now,
                  durationMin: 45,
                  note: "Footwork session",
                  detail: { type: "plain", felt: null, location: null, event: null, sessionName: null, restType: null, sleepHours: null, sleepQuality: null, sore: null },
                  moveIds: ["move-2"],
                },
              ]
            : [],
      notes: [],
      updatedAt: now,
    },
  };
}

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".ttf": "font/ttf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

type CdpMessage = { id?: number; method?: string; params?: unknown; result?: unknown; error?: unknown };

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!existsSync(DIST)) {
    console.error(`No export at ${DIST}. Run "bun run export:web" first.`);
    process.exit(1);
  }
  if (!existsSync(CHROME)) {
    console.error(`Chrome not found at ${CHROME}.`);
    process.exit(1);
  }

  const profile = mkdtempSync(join(tmpdir(), "movesbook-shoot-"));
  const server = Bun.serve({
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      if (url.pathname === "/__seed") {
        const mode = (url.searchParams.get("mode") === "dark" ? "dark" : "light") as
          | "light"
          | "dark";
        const route = url.searchParams.get("route") ?? "/";
        const seedMoves = Number(url.searchParams.get("seedMoves") ?? "1");
        const payload = JSON.stringify(fixtureBook(mode, seedMoves));
        return new Response(
          `<!doctype html><meta charset="utf-8"><script>
            localStorage.setItem("movesbook.book", ${JSON.stringify(payload)});
            location.replace(${JSON.stringify(route)});
          </script>`,
          { headers: { "content-type": "text/html; charset=utf-8" } },
        );
      }
      const path = join(DIST, url.pathname);
      const file = Bun.file(path);
      if (await file.exists()) {
        const extension = url.pathname.slice(url.pathname.lastIndexOf("."));
        return new Response(file, {
          headers: { "content-type": MIME[extension] ?? "application/octet-stream" },
        });
      }
      return new Response(Bun.file(join(DIST, "index.html")), {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    },
  });

  const seedUrl = `http://localhost:${server.port}/__seed?mode=${args.mode}&route=${encodeURIComponent(args.route)}&seedMoves=${args.seedMoves}`;
  const chrome = Bun.spawn([
    CHROME,
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--user-data-dir=${profile}`,
    `--remote-debugging-port=${DEBUG_PORT}`,
    seedUrl,
  ], { stdout: "ignore", stderr: "ignore" });

  const fail = (message: string): never => {
    console.error(message);
    chrome.kill();
    server.stop(true);
    rmSync(profile, { recursive: true, force: true });
    process.exit(1);
  };

  // Wait for the debug endpoint to expose our seed page.
  let target: { webSocketDebuggerUrl: string } | null = null;
  for (let attempt = 0; attempt < 60 && !target; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    try {
      const list = (await fetch(`http://localhost:${DEBUG_PORT}/json`).then((response) =>
        response.json(),
      )) as { type: string; url: string; webSocketDebuggerUrl: string }[];
      const found = list.find((entry) => entry.type === "page" && entry.url.startsWith("http://"));
      if (found) target = found;
    } catch {
      /* chrome not ready */
    }
  }
  if (!target) fail("Chrome never exposed a page target");

  const socket = new WebSocket(target!.webSocketDebuggerUrl);
  await new Promise<void>((resolve, reject) => {
    socket.onopen = () => resolve();
    socket.onerror = () => reject(new Error("CDP WebSocket failed"));
  }).catch(() => fail("Could not attach to the page"));

  let nextId = 1;
  const pending = new Map<number, (message: CdpMessage) => void>();
  socket.onmessage = (event) => {
    const message = JSON.parse(String(event.data)) as CdpMessage;
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)!(message);
      pending.delete(message.id);
    }
  };
  const send = (method: string, params: Record<string, unknown> = {}) => {
    const id = nextId++;
    return new Promise<CdpMessage>((resolve, reject) => {
      pending.set(id, (message) =>
        message.error ? reject(new Error(JSON.stringify(message.error))) : resolve(message),
      );
      socket.send(JSON.stringify({ id, method, params }));
    });
  };

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: args.width,
    height: args.height,
    deviceScaleFactor: args.scale,
    mobile: true,
  });

  // The app redirects Entry -> /(tabs); wait for the book UI to be in the DOM.
  const readyExpression = `document.body && document.body.innerText.length > 0`;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const evaluated = await send("Runtime.evaluate", {
      expression: readyExpression,
      returnByValue: true,
    });
    if (evaluated.result && (evaluated.result as { value?: unknown }).value) break;
  }

  const screenshot = await send("Page.captureScreenshot", { format: "png" });
  const base64 = (screenshot.result as { data: string }).data;
  const out = resolve(ROOT, args.out);
  await mkdir(dirname(out), { recursive: true });
  await Bun.write(out, Buffer.from(base64, "base64"));

  socket.close();
  chrome.kill();
  server.stop(true);
  rmSync(profile, { recursive: true, force: true });
  console.log(`Wrote ${args.out} (${args.mode}, ${args.width}x${args.height} @${args.scale}x)`);
}

await main();

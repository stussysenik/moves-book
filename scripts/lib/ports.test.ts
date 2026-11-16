import { describe, expect, it } from "vitest";
import {
  classifyOccupant,
  extractBundleUrl,
  isDevExecutable,
  isDevOrchestrator,
  isWithinRoot,
  parseCwd,
  parseListenerPids,
} from "./ports";

const root = "/Users/senik/Desktop/moves-book";

describe("port ownership", () => {
  it("treats the repository and its children as inside the root", () => {
    expect(isWithinRoot(root, root)).toBe(true);
    expect(isWithinRoot(root, `${root}/apps/api`)).toBe(true);
    expect(isWithinRoot(root, `${root}/apps/mobile`)).toBe(true);
  });

  it("does not confuse a sibling directory with a child", () => {
    expect(isWithinRoot(root, `${root}-other/apps/api`)).toBe(false);
    expect(isWithinRoot(root, "/Users/senik/Desktop")).toBe(false);
    expect(isWithinRoot(root, null)).toBe(false);
  });

  it("only trusts the executable, never arguments that mention bun", () => {
    expect(isDevExecutable("bun run --watch src/server.ts")).toBe(true);
    expect(isDevExecutable("node /repo/node_modules/.bin/expo start --web")).toBe(true);
    expect(isDevExecutable("/opt/homebrew/bin/bun run dev")).toBe(true);
    expect(isDevExecutable("zsh -c 'bun run dev:app'")).toBe(false);
    expect(isDevExecutable("python3 -m http.server 8787")).toBe(false);
  });

  it("claims this repository's dev servers", () => {
    expect(
      classifyOccupant(
        {
          pid: 10,
          command: "bun run --watch src/server.ts",
          cwd: `${root}/apps/api`,
        },
        root,
      ),
    ).toBe("ours");

    expect(
      classifyOccupant(
        {
          pid: 11,
          command: "node /repo/node_modules/.bin/expo start --web --port 8099",
          cwd: `${root}/apps/mobile`,
        },
        root,
      ),
    ).toBe("ours");
  });

  it("refuses to claim another project's process on the same port", () => {
    expect(
      classifyOccupant(
        {
          pid: 12,
          command: "node /other/node_modules/.bin/expo start --web --port 8099",
          cwd: "/Users/senik/Desktop/another-project",
        },
        root,
      ),
    ).toBe("foreign");
  });

  it("refuses a non-dev command even when its cwd is inside the repository", () => {
    expect(
      classifyOccupant(
        { pid: 13, command: "python3 -m http.server 8787", cwd: `${root}/apps/api` },
        root,
      ),
    ).toBe("foreign");
  });

  it("refuses a shell that merely typed a bun command", () => {
    expect(
      classifyOccupant(
        { pid: 14, command: "zsh -c 'bun run dev:app'", cwd: root },
        root,
      ),
    ).toBe("foreign");
  });

  it("refuses a process whose directory could not be read", () => {
    expect(
      classifyOccupant({ pid: 15, command: "bun run dev", cwd: null }, root),
    ).toBe("foreign");
  });

  it("trusts a lock only when it names this checkout's orchestrator", () => {
    expect(
      isDevOrchestrator({ pid: 16, command: "bun run scripts/dev.ts", cwd: root }, root),
    ).toBe(true);
    expect(
      isDevOrchestrator({ pid: 17, command: "bun run scripts/dev.ts", cwd: "/other/project" }, root),
    ).toBe(false);
    expect(
      isDevOrchestrator({ pid: 18, command: "bun run scripts/seed.ts", cwd: root }, root),
    ).toBe(false);
    expect(
      isDevOrchestrator({ pid: 19, command: "zsh -c 'bun run scripts/dev.ts'", cwd: root }, root),
    ).toBe(false);
  });
});

describe("lsof parsing", () => {
  it("deduplicates listener PIDs and ignores malformed lines", () => {
    expect(parseListenerPids("p7555\np7556\np7555\nnoise\n")).toEqual([7555, 7556]);
  });

  it("reads the cwd field from lsof output", () => {
    expect(parseCwd("p7555\nfcwd\nn/Users/senik/Desktop/moves-book/apps/api\n")).toBe(
      "/Users/senik/Desktop/moves-book/apps/api",
    );
  });

  it("returns null when lsof prints no directory", () => {
    expect(parseCwd("p7555\n")).toBeNull();
  });
});

describe("web shell parsing", () => {
  it("resolves the Metro bundle the browser will request", () => {
    const html = `<div id="root"></div><script src="/apps/mobile/node_modules/expo-router/entry.bundle?platform=web&dev=true" defer></script>`;
    expect(extractBundleUrl(html, "http://127.0.0.1:8099")).toBe(
      "http://127.0.0.1:8099/apps/mobile/node_modules/expo-router/entry.bundle?platform=web&dev=true",
    );
  });

  it("returns null when the shell has no bundle script", () => {
    expect(extractBundleUrl(`<div id="root"></div>`, "http://127.0.0.1:8099")).toBeNull();
    expect(extractBundleUrl(`<script src="/main.js"></script>`, "http://127.0.0.1:8099")).toBeNull();
  });

  it("ignores a src that is not a resolvable URL", () => {
    expect(extractBundleUrl(`<script src="http://[bad/entry.bundle"></script>`, "http://127.0.0.1:8099")).toBeNull();
  });
});

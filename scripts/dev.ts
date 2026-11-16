import { closeSync, openSync, readFileSync, unlinkSync, writeSync } from "node:fs";
import nodePath from "node:path";
import { fileURLToPath } from "node:url";
import {
  classifyOccupant,
  extractBundleUrl,
  formatOccupant,
  isDevOrchestrator,
  parseCwd,
  parseListenerPids,
  type PortOccupant,
  type ProcessInfo,
} from "./lib/ports";

const repoRoot = nodePath.resolve(nodePath.dirname(fileURLToPath(import.meta.url)), "..");
const lockFile = nodePath.join(repoRoot, ".movesbook-dev.lock");

interface Service {
  name: "api" | "mobile";
  port: number;
  cwd: string;
  command: string[];
}

const apiService: Service = {
  name: "api",
  port: 8787,
  cwd: nodePath.join(repoRoot, "apps/api"),
  command: [process.execPath, "run", "dev"],
};

const mobileService: Service = {
  name: "mobile",
  port: 8099,
  cwd: nodePath.join(repoRoot, "apps/mobile"),
  command: [process.execPath, "run", "web"],
};

const services = [apiService, mobileService] as const;

type Child = ReturnType<typeof Bun.spawn>;
type RunningChild = { service: Service; child: Child };

const running: RunningChild[] = [];
let stopping = false;
let claimed = false;

function log(message: string): void {
  console.log(`[dev] ${message}`);
}

function fail(message: string): void {
  console.error(`[dev] ${message}`);
}

function runSync(command: string[]): { code: number; stdout: string; stderr: string } {
  const result = Bun.spawnSync({
    cmd: command,
    stdin: "ignore",
    stdout: "pipe",
    stderr: "pipe",
  });

  return {
    code: result.exitCode ?? 1,
    stdout: result.stdout?.toString() ?? "",
    stderr: result.stderr?.toString() ?? "",
  };
}

interface ProcessRecord extends ProcessInfo {
  ppid: number;
}

function readProcess(pid: number): ProcessRecord | null {
  const ps = runSync(["ps", "-p", String(pid), "-o", "pid=,ppid=,command="]);
  if (ps.code !== 0) return null;

  const match = /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(ps.stdout.trim());
  if (!match?.[1] || !match[2] || !match[3]) return null;

  const cwd = runSync(["lsof", "-a", "-p", String(pid), "-d", "cwd", "-Fn"]);

  return {
    pid: Number(match[1]),
    ppid: Number(match[2]),
    command: match[3],
    cwd: parseCwd(cwd.stdout),
  };
}

function listOccupants(port: number): PortOccupant[] {
  const listeners = runSync(["lsof", "-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-Fp"]);
  if (listeners.code !== 0) return [];

  const occupants: PortOccupant[] = [];
  for (const pid of parseListenerPids(listeners.stdout)) {
    const processInfo = readProcess(pid);
    if (!processInfo) continue;
    occupants.push({
      port,
      pid: processInfo.pid,
      command: processInfo.command,
      cwd: processInfo.cwd,
    });
  }
  return occupants;
}

interface ProcessTableEntry {
  pid: number;
  ppid: number;
}

function readProcessTable(): ProcessTableEntry[] {
  const ps = runSync(["ps", "-axo", "pid=,ppid="]);
  if (ps.code !== 0) return [];

  const entries: ProcessTableEntry[] = [];
  for (const line of ps.stdout.split(/\r?\n/)) {
    const match = /^\s*(\d+)\s+(\d+)\s*$/.exec(line);
    if (match?.[1] && match[2]) {
      entries.push({ pid: Number(match[1]), ppid: Number(match[2]) });
    }
  }
  return entries;
}

/** BFS order: parents before their descendants. */
function collectDescendants(rootPids: number[]): number[] {
  const children = new Map<number, number[]>();
  for (const entry of readProcessTable()) {
    const siblings = children.get(entry.ppid) ?? [];
    siblings.push(entry.pid);
    children.set(entry.ppid, siblings);
  }

  const seen = new Set(rootPids);
  const queue = [...rootPids];
  const descendants: number[] = [];

  while (queue.length > 0) {
    const parent = queue.shift();
    if (parent === undefined) break;

    for (const child of children.get(parent) ?? []) {
      if (seen.has(child)) continue;
      seen.add(child);
      descendants.push(child);
      queue.push(child);
    }
  }

  return descendants;
}

function signal(pid: number, name: NodeJS.Signals): void {
  if (pid <= 1 || pid === process.pid) return;
  try {
    process.kill(pid, name);
  } catch {
    // The process already exited; nothing to release.
  }
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

interface DevLock {
  pid: number;
  startedAt: string;
}

function readLock(): DevLock | null {
  try {
    const parsed = JSON.parse(readFileSync(lockFile, "utf8")) as Partial<DevLock>;
    if (typeof parsed.pid !== "number" || !Number.isInteger(parsed.pid) || parsed.pid <= 1) {
      return null;
    }
    return {
      pid: parsed.pid,
      startedAt: typeof parsed.startedAt === "string" ? parsed.startedAt : "unknown",
    };
  } catch {
    return null;
  }
}

/** Remove the lock only when it still names `expectedPid`; never clobber a successor. */
function removeLock(expectedPid?: number): void {
  if (expectedPid !== undefined && readLock()?.pid !== expectedPid) return;
  try {
    unlinkSync(lockFile);
  } catch {
    // Already gone.
  }
}

/** The lock is authoritative only while its PID is a live dev.ts process in this checkout. */
function lockOwner(): ProcessRecord | null {
  const lock = readLock();
  if (!lock || !isAlive(lock.pid)) return null;

  const owner = readProcess(lock.pid);
  return owner && isDevOrchestrator(owner, repoRoot) ? owner : null;
}

function isAlreadyExists(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "EEXIST";
}

/**
 * One orchestrator owns the stack. A live predecessor is stopped before the new
 * lock is written, so its shutdown cannot delete the successor's lock.
 */
async function acquireLock(): Promise<void> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const owner = lockOwner();
    if (owner) {
      log(`taking over the dev stack from pid ${owner.pid}`);
      await terminateTree([owner.pid, ...ownedAncestors(owner.pid)]);
      removeLock(owner.pid);
    } else {
      removeLock();
    }

    try {
      const fd = openSync(lockFile, "wx", 0o600);
      try {
        writeSync(fd, `${JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() })}\n`);
      } finally {
        closeSync(fd);
      }
      return;
    } catch (error) {
      if (!isAlreadyExists(error) || attempt === 1) throw error;
    }
  }
}

async function waitForExit(pids: number[], timeoutMs: number): Promise<number[]> {
  const deadline = Date.now() + timeoutMs;
  let remaining = pids.filter(isAlive);

  while (remaining.length > 0 && Date.now() < deadline) {
    await Bun.sleep(50);
    remaining = remaining.filter(isAlive);
  }

  return remaining;
}

/** Signal children before parents, then escalate only the survivors. */
async function terminateTree(rootPids: number[]): Promise<void> {
  const roots = [...new Set(rootPids.filter((pid) => pid > 1 && pid !== process.pid))];
  if (roots.length === 0) return;

  const all = [...new Set([...roots, ...collectDescendants(roots)])];
  for (const pid of [...all].reverse()) signal(pid, "SIGTERM");

  const survivors = await waitForExit(all, 3000);
  for (const pid of survivors.reverse()) signal(pid, "SIGKILL");
  await waitForExit(survivors, 1000);
}

/**
 * A listener's wrapper (`bun run --cwd apps/api dev`, an older orchestrator)
 * also belongs to the dev stack. Stop at PID 1 or at anything not ours, so a
 * shell that typed the command is never part of the kill list.
 */
function ownedAncestors(pid: number): number[] {
  const ancestors: number[] = [];
  let child = readProcess(pid);

  while (child && child.ppid > 1) {
    const parent = readProcess(child.ppid);
    if (!parent || parent.pid === process.pid) break;
    if (classifyOccupant(parent, repoRoot) !== "ours") break;

    ancestors.push(parent.pid);
    child = parent;
  }

  return ancestors;
}

async function terminateOwned(
  entries: Array<{ service: Service; occupant: PortOccupant }>,
): Promise<void> {
  if (entries.length === 0) return;

  const roots = [
    ...new Set(entries.flatMap(({ occupant }) => [occupant.pid, ...ownedAncestors(occupant.pid)])),
  ];
  await terminateTree(roots);
}

async function claimPorts(): Promise<void> {
  const inspections = services.map((service) => ({
    service,
    occupants: listOccupants(service.port),
  }));

  const foreign = inspections.flatMap(({ service, occupants }) =>
    occupants
      .filter((occupant) => classifyOccupant(occupant, repoRoot) === "foreign")
      .map((occupant) => ({ service, occupant })),
  );

  if (foreign.length > 0) {
    for (const { service, occupant } of foreign) {
      fail(`:${service.port} is not owned by MovesBook: ${formatOccupant(occupant)}`);
    }
    throw new Error(
      "Refusing to stop a foreign process. Stop it yourself, or free the port before running dev:app.",
    );
  }

  const owned = inspections.flatMap(({ service, occupants }) =>
    occupants
      .filter((occupant) => classifyOccupant(occupant, repoRoot) === "ours")
      .map((occupant) => ({ service, occupant })),
  );

  if (owned.length > 0) {
    for (const { service, occupant } of owned) {
      log(`reclaiming :${service.port} from ${formatOccupant(occupant)}`);
    }
    await terminateOwned(owned);
  }

  for (const { service } of inspections) {
    const remaining = listOccupants(service.port);
    if (remaining.length > 0) {
      for (const occupant of remaining) {
        fail(`:${service.port} is still held by ${formatOccupant(occupant)}`);
      }
      throw new Error(`Could not release :${service.port}.`);
    }
    log(`:${service.port} ready for ${service.name}`);
  }
}

async function stop(): Promise<number> {
  const lock = readLock();
  const owner = lockOwner();

  if (lock && owner) {
    log(`stopping dev stack pid ${owner.pid}`);
    await terminateTree([owner.pid, ...ownedAncestors(owner.pid)]);
    removeLock(lock.pid);
  } else if (lock) {
    removeLock(lock.pid);
  }

  const occupants = services.flatMap((service) =>
    listOccupants(service.port).map((occupant) => ({ service, occupant })),
  );

  if (occupants.length === 0) {
    for (const service of services) log(`:${service.port} is free`);
    return 0;
  }

  const owned = occupants.filter(({ occupant }) => classifyOccupant(occupant, repoRoot) === "ours");
  const foreign = occupants.filter(({ occupant }) => classifyOccupant(occupant, repoRoot) === "foreign");

  for (const { service, occupant } of foreign) {
    log(`leaving :${service.port} alone: ${formatOccupant(occupant)} is not MovesBook`);
  }

  if (owned.length > 0) {
    for (const { service, occupant } of owned) {
      log(`stopping :${service.port} ${formatOccupant(occupant)}`);
    }
    await terminateOwned(owned);
  }

  let code = 0;
  for (const service of services) {
    const remaining = listOccupants(service.port);
    if (remaining.length === 0) {
      log(`:${service.port} released`);
    } else {
      for (const occupant of remaining) {
        fail(`:${service.port} is still held by ${formatOccupant(occupant)}`);
      }
      code = 1;
    }
  }

  return code;
}

/** Sweep listeners this stack still owns, including any that escaped the child tree. */
async function releaseOwnedListeners(): Promise<void> {
  const owned = services.flatMap((service) =>
    listOccupants(service.port)
      .filter((occupant) => classifyOccupant(occupant, repoRoot) === "ours")
      .map((occupant) => ({ service, occupant })),
  );

  if (owned.length === 0) return;

  for (const { service, occupant } of owned) {
    log(`stopping leftover :${service.port} ${formatOccupant(occupant)}`);
  }
  await terminateOwned(owned);
}

async function shutdown(code: number, message?: string): Promise<void> {
  if (stopping) return;
  stopping = true;

  if (message) log(message);

  if (running.length > 0) {
    log(`stopping ${running.map(({ service }) => service.name).join(" and ")}`);
    await terminateTree(running.map(({ child }) => child.pid));
  }

  if (claimed) await releaseOwnedListeners();

  const held = services.flatMap((service) =>
    listOccupants(service.port).map((occupant) => `:${service.port} ${formatOccupant(occupant)}`),
  );

  if (held.length > 0) {
    fail(`warning: ${held.join("; ")} still listening`);
  } else {
    log(`ports ${services.map((service) => service.port).join(" and ")} released`);
  }

  removeLock(process.pid);
  process.exit(code);
}

function spawnService(service: Service): Child {
  log(`starting ${service.name}: ${service.command.join(" ")} (:${service.port})`);
  return Bun.spawn({
    cmd: service.command,
    cwd: service.cwd,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });
}

async function waitForApi(child: Child, timeoutMs = 15_000): Promise<string | null> {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) return `api exited with code ${child.exitCode}`;

    try {
      const response = await fetch(`http://127.0.0.1:${apiService.port}/health`, {
        signal: AbortSignal.timeout(750),
      });
      if (response.ok) {
        const body = (await response.json().catch(() => null)) as { service?: unknown } | null;
        if (body?.service === "movesbook-api") return null;
      }
    } catch {
      // Not listening yet.
    }

    await Bun.sleep(200);
  }

  return `api did not answer /health on :${apiService.port} within ${timeoutMs / 1000}s`;
}

interface TextResponse {
  ok: boolean;
  status: number;
  contentType: string;
  body: string;
}

async function readText(url: string, timeoutMs: number): Promise<TextResponse | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    return {
      ok: response.ok,
      status: response.status,
      contentType: response.headers.get("content-type") ?? "",
      body: await response.text(),
    };
  } catch {
    // Connection refused, compile still running, or timeout: poll again.
    return null;
  }
}

/**
 * A listening port is not a working page. Expo opens the browser and Metro
 * compiles the bundle lazily, so "ready" must mean the shell a browser receives
 * and the bundle it references actually resolve — otherwise the tab spins on a
 * shell forever while the orchestrator reports success.
 */
async function waitForWeb(child: Child, port: number, timeoutMs = 210_000): Promise<string | null> {
  const origin = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + timeoutMs;
  let compilingSince: number | null = null;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) return `mobile exited with code ${child.exitCode}`;

    if (listOccupants(port).length === 0) {
      await Bun.sleep(250);
      continue;
    }

    const shell = await readText(`${origin}/`, 2000);
    if (!shell?.ok || !shell.body.includes('id="root"')) {
      await Bun.sleep(250);
      continue;
    }

    const bundleUrl = extractBundleUrl(shell.body, origin);
    if (!bundleUrl) return "mobile served a page without a web bundle script";

    if (compilingSince === null) {
      compilingSince = Date.now();
      log("compiling the web bundle (the first build can take a minute)");
    }

    const bundle = await readText(bundleUrl, Math.max(1000, deadline - Date.now()));
    if (!bundle) continue;

    if (!bundle.ok || bundle.contentType.includes("json")) {
      return `web bundle failed with ${bundle.status}: ${bundle.body.slice(0, 300)}`;
    }
    if (bundle.body.length === 0) return "web bundle came back empty";

    log(`web bundle compiled in ${((Date.now() - compilingSince) / 1000).toFixed(1)}s`);
    return null;
  }

  return `mobile did not serve a compiled web page on :${port} within ${timeoutMs / 1000}s`;
}

async function start(): Promise<void> {
  log(`workspace ${repoRoot}`);
  await acquireLock();
  if (stopping) return;

  await claimPorts();
  claimed = true;
  if (stopping) return;

  const api = spawnService(apiService);
  running.push({ service: apiService, child: api });

  const apiFailure = await waitForApi(api);
  if (apiFailure) {
    await shutdown(1, apiFailure);
    return;
  }
  log(`api ready at http://localhost:${apiService.port}`);

  const mobile = spawnService(mobileService);
  running.push({ service: mobileService, child: mobile });

  const mobileFailure = await waitForWeb(mobile, mobileService.port);
  if (mobileFailure) {
    await shutdown(1, mobileFailure);
    return;
  }
  log(`mobile ready at http://localhost:${mobileService.port}`);
  log("both servers running; Ctrl-C stops both");

  const exit = await Promise.race(
    running.map(({ service, child }) => child.exited.then((code) => ({ service, child, code }))),
  );

  if (stopping) return;

  const index = running.findIndex((entry) => entry.child === exit.child);
  if (index >= 0) running.splice(index, 1);

  const remaining = running.map(({ service }) => service.name).join(" and ");
  await shutdown(exit.code, `${exit.service.name} exited with code ${exit.code}${remaining ? `; stopping ${remaining}` : ""}`);
}

process.on("SIGINT", () => {
  void shutdown(130, "interrupted");
});

process.on("SIGTERM", () => {
  void shutdown(143, "terminated");
});

process.on("SIGHUP", () => {
  void shutdown(129, "terminal closed");
});

const command = process.argv[2] ?? "start";

if (command === "stop") {
  const code = await stop();
  process.exit(code);
} else if (command === "start") {
  start().catch((error: unknown) => {
    fail(error instanceof Error ? error.message : String(error));
    void shutdown(1);
  });
} else {
  fail(`unknown command "${command}". Use start (default) or stop.`);
  process.exit(1);
}

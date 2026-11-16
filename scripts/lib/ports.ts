import nodePath from "node:path";

export interface ProcessInfo {
  pid: number;
  command: string;
  cwd: string | null;
}

export interface PortOccupant extends ProcessInfo {
  port: number;
}

export type Ownership = "ours" | "foreign";

/**
 * True when `candidate` is the root itself or lives below it. A prefix check
 * would call `/repo-other` part of `/repo`; `path.relative` does not.
 */
export function isWithinRoot(root: string, candidate: string | null): boolean {
  if (!candidate) return false;
  const relative = nodePath.relative(nodePath.resolve(root), nodePath.resolve(candidate));
  return relative === "" || (!relative.startsWith(`..${nodePath.sep}`) && relative !== ".." && !nodePath.isAbsolute(relative));
}

/**
 * Only the executable decides whether a process belongs to the dev stack.
 * Looking at the whole command would classify `zsh -c "bun run dev:app"` as
 * a Bun process and let cleanup walk up into the user's shell.
 */
export function isDevExecutable(command: string): boolean {
  const executable = command.trim().split(/\s+/)[0] ?? "";
  const name = nodePath.basename(executable).toLowerCase();
  return name === "bun" || name === "node" || name === "expo";
}

export function classifyOccupant(occupant: ProcessInfo, repoRoot: string): Ownership {
  if (!isWithinRoot(repoRoot, occupant.cwd)) return "foreign";
  return isDevExecutable(occupant.command) ? "ours" : "foreign";
}

/** A lock is trustworthy only when its PID is this checkout's dev orchestrator. */
export function isDevOrchestrator(occupant: ProcessInfo, repoRoot: string): boolean {
  return (
    isWithinRoot(repoRoot, occupant.cwd) &&
    isDevExecutable(occupant.command) &&
    occupant.command.includes("scripts/dev.ts")
  );
}

/** Parse `lsof -Fp` output (`p123`) into unique PIDs. */
export function parseListenerPids(stdout: string): number[] {
  const pids = new Set<number>();
  for (const line of stdout.split(/\r?\n/)) {
    const match = /^p(\d+)$/.exec(line.trim());
    if (match?.[1]) pids.add(Number(match[1]));
  }
  return [...pids];
}

/** Parse `lsof -d cwd -Fn` output (`n/path`) into the cwd field. */
export function parseCwd(stdout: string): string | null {
  for (const line of stdout.split(/\r?\n/)) {
    if (line.startsWith("n") && line.length > 1) return line.slice(1);
  }
  return null;
}

/**
 * The web shell references its Metro bundle in a script tag. A listening port
 * proves nothing about that bundle, so readiness checks it directly: resolving
 * the URL the browser will request is the only way to know the page can load.
 */
export function extractBundleUrl(html: string, origin: string): string | null {
  const match = /<script[^>]*\bsrc="([^"]*\.bundle[^"]*)"/i.exec(html);
  if (!match?.[1]) return null;

  try {
    return new URL(match[1], origin).toString();
  } catch {
    return null;
  }
}

export function formatOccupant(occupant: ProcessInfo): string {
  return `pid ${occupant.pid} (${occupant.command}) in ${occupant.cwd ?? "an unknown directory"}`;
}

const API_PORT = 8787;

const LOOPBACK = `http://localhost:${API_PORT}`;

/**
 * In development the phone pulls its bundle from `hostUri`, so that same host is
 * the machine running the API. `localhost` on a phone is the phone.
 */
export function apiBaseUrl(hostUri?: string | null, override?: string | undefined): string {
  const explicit = override?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  const host = devServerHostname(hostUri);
  return host ? `http://${host}:${API_PORT}` : LOOPBACK;
}

function devServerHostname(hostUri?: string | null): string | null {
  if (!hostUri) return null;
  const authority = hostUri.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").replace(/^\/+/, "");
  try {
    const { hostname } = new URL(`http://${authority}`);
    return hostname || null;
  } catch {
    return null;
  }
}

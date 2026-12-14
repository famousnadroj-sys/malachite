const EXACT_PUSH_HOSTS = new Set([
  "fcm.googleapis.com",
  "web.push.apple.com",
  "push.services.mozilla.com",
  "push.services.opera.com",
  "notify.windows.com",
]);

export function isAllowedWebPushEndpoint(value: string): boolean {
  if (typeof value !== "string" || value.length < 16 || value.length > 2048) return false;
  let endpoint: URL;
  try {
    endpoint = new URL(value);
  } catch {
    return false;
  }

  if (
    endpoint.protocol !== "https:" ||
    endpoint.username !== "" ||
    endpoint.password !== "" ||
    (endpoint.port !== "" && endpoint.port !== "443") ||
    endpoint.hash !== ""
  ) return false;

  const host = endpoint.hostname.toLowerCase();
  return EXACT_PUSH_HOSTS.has(host) ||
    host.endsWith(".push.services.mozilla.com") ||
    host.endsWith(".notify.windows.com");
}

export function safeLocalRedirect(value: string | null | undefined, baseUrl: string, fallback = "/dashboard") {
  try {
    const base = new URL(baseUrl);
    const destination = new URL(value || fallback, base);
    if (destination.origin !== base.origin) return fallback;
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return fallback;
  }
}

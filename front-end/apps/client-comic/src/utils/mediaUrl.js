const API_ORIGIN =
  (import.meta.env.VITE_API_URL && String(import.meta.env.VITE_API_URL).replace(/\/$/, "")) ||
  "http://localhost:5000";

export function resolveMediaUrl(path) {
  if (!path || typeof path !== "string") return "";
  const t = path.trim();
  if (!t) return "";
  if (
    t.startsWith("http://") ||
    t.startsWith("https://") ||
    t.startsWith("data:")
  ) {
    return t;
  }
  return `${API_ORIGIN}${t.startsWith("/") ? t : `/${t}`}`;
}

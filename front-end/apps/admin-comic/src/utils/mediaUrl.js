const API_ORIGIN = "http://localhost:5000";

export function resolveMediaUrl(path) {
  if (!path) return "";
  const p = String(path).trim();
  if (!p) return "";
  if (p.startsWith("http://") || p.startsWith("https://")) return p;
  return `${API_ORIGIN}${p.startsWith("/") ? p : `/${p}`}`;
}


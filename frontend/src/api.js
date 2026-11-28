const BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function call(path, options) {
  const res = await fetch(BASE + path, options);
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json()).detail || msg; } catch {}
    throw new Error(msg);
  }
  return res.json();
}
const post = (path, body) =>
  call(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const api = {
  health: () => call("/"),
  stats: () => call("/api/stats"),
  infrastructure: () => call("/api/infrastructure"),
  scenarios: () => call("/api/scenarios"),
  baseline: () => call("/api/risk/baseline"),
  simulate: (spec) => post("/api/simulate", spec),
  routes: (source, target, failedNodes = [], failedEdges = []) => {
    const q = new URLSearchParams({ source, target });
    failedNodes.forEach((n) => q.append("failed_nodes", n));
    failedEdges.forEach((e) => q.append("failed_edges", e));
    return call("/api/routes?" + q.toString());
  },
};

export const LEVEL_STYLE = {
  Low: { text: "text-emerald-400", bg: "bg-emerald-500", ring: "border-emerald-500/40" },
  Moderate: { text: "text-yellow-400", bg: "bg-yellow-500", ring: "border-yellow-500/40" },
  High: { text: "text-orange-400", bg: "bg-orange-500", ring: "border-orange-500/40" },
  Critical: { text: "text-red-400", bg: "bg-red-500", ring: "border-red-500/40" },
};

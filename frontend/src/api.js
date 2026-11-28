const BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function call(path, options, asText = false) {
  const res = await fetch(BASE + path, options);
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json()).detail || msg; } catch {}
    throw new Error(msg);
  }
  return asText ? res.text() : res.json();
}
const opts = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
const post = (path, body) => call(path, opts(body));

export const api = {
  health: () => call("/"),
  stats: () => call("/api/stats"),
  infrastructure: () => call("/api/infrastructure"),
  scenarios: () => call("/api/scenarios"),
  baseline: () => call("/api/risk/baseline"),
  simulate: (spec) => post("/api/simulate", spec),
  incidents: () => call("/api/incidents"),
  replay: (id) => post(`/api/incidents/${id}/replay`),
  compare: (scenarioIds = [], incidentIds = []) => post("/api/compare", { scenario_ids: scenarioIds, incident_ids: incidentIds }),
  monteCarlo: ({ trials = 200, k = 2, kind = "" } = {}) =>
    call(`/api/risk/montecarlo?${new URLSearchParams({ trials, k, ...(kind ? { kind } : {}) })}`),
  nodeRanking: () => call("/api/risk/nodes"),
  report: (spec) => call("/api/report", opts(spec), true),
  incidentReport: (id) => call(`/api/incidents/${id}/report`, opts({}), true),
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

export function download(filename, text, type = "text/markdown") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const CATEGORY_LABEL = {
  cable_cut: "Cable cut", natural_disaster: "Natural disaster", power_outage: "Power outage",
  cloud_outage: "Cloud outage", software_failure: "Software failure", routing_failure: "Routing failure",
  sabotage_suspected: "Suspected sabotage", cyberattack: "Cyberattack", node_outage: "Hub outage",
};

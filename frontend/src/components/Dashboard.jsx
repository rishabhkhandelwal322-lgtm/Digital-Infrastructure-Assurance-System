import { useCallback, useEffect, useState } from "react";
import { api, download } from "../api.js";
import StatCards from "./StatCards.jsx";
import InfraMap from "./InfraMap.jsx";
import Simulator from "./Simulator.jsx";
import ThreatPanel from "./ThreatPanel.jsx";
import RoutesPanel from "./RoutesPanel.jsx";
import Recommendations from "./Recommendations.jsx";
import RecoveryTimeline from "./RecoveryTimeline.jsx";

export default function Dashboard({ injected }) {
  const [infra, setInfra] = useState(null);
  const [scenarios, setScenarios] = useState([]);
  const [stats, setStats] = useState(null);
  const [result, setResult] = useState(injected?.result || null);
  const [spec, setSpec] = useState(null);
  const [route, setRoute] = useState(null);
  const [picked, setPicked] = useState([]);
  const [loading, setLoading] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [backend, setBackend] = useState("checking");
  const [lastRefresh, setLastRefresh] = useState(null);

  const loadWorkspace = useCallback(async () => {
    setWorkspaceLoading(true);
    setError("");
    setBackend("checking");
    try {
      await api.health();
      setBackend("online");
      const [i, s, st] = await Promise.all([api.infrastructure(), api.scenarios(), api.stats()]);
      setInfra(i);
      setScenarios(s);
      setStats(st);
      setLastRefresh(new Date());
    } catch (e) {
      setBackend("offline");
      setError(`Unable to load the workspace: ${e.message}. Check that the DIA API is running at the configured VITE_API_URL (default http://127.0.0.1:8000).`);
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => { loadWorkspace(); }, [loadWorkspace]);
  useEffect(() => {
    if (injected?.result) {
      setResult(injected.result);
      setRoute(null);
      setSpec(null);
    }
  }, [injected]);

  const run = async (scenarioSpec) => {
    setLoading(true);
    setError("");
    setRoute(null);
    setSpec(scenarioSpec);
    try {
      setResult(await api.simulate(scenarioSpec));
    } catch (e) {
      setError(`Simulation failed: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setSpec(null);
    setRoute(null);
    setPicked([]);
    setError("");
  };

  const toggleNode = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const exportReport = async () => {
    if (!result) return;
    setExporting(true);
    setError("");
    try {
      const markdown = result.incident?.id
        ? await api.incidentReport(result.incident.id)
        : spec
          ? await api.report(spec)
          : `# DIA simulation result\n\n${result.summary || "Simulation result"}\n\n``json\n${JSON.stringify(result, null, 2)}\n``\n`;
      download("DIA-simulation-report.md", markdown);
    } catch (e) {
      setError(`Could not export the report: ${e.message}`);
    } finally {
      setExporting(false);
    }
  };

  if (workspaceLoading && !infra) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-cyan-400" />
        <p className="text-sm text-slate-300">Connecting to the DIA workspace…</p>
        <p className="mt-2 text-xs text-slate-500">Loading infrastructure, scenarios and summary metrics.</p>
      </div>
    );
  }

  if (!infra) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-red-300">Workspace unavailable</p>
          <h2 className="mt-2 text-lg font-semibold text-white">Could not connect to the DIA backend</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">{error}</p>
          <button onClick={loadWorkspace} disabled={workspaceLoading}
            className="mt-5 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">
            {workspaceLoading ? "Retrying…" : "Retry connection"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-7xl space-y-5 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-panel/70 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="flex items-center gap-2 font-semibold text-slate-200">
            <span className={`h-2 w-2 rounded-full ${backend === "online" ? "bg-emerald-400 shadow-[0_0_10px_#34d399]" : "bg-red-400"}`} />
            API {backend === "online" ? "connected" : "disconnected"}
          </span>
          <span className="text-slate-500">·</span>
          <span className="text-slate-400">Last refreshed: {lastRefresh?.toLocaleTimeString() || "—"}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {result && <button onClick={exportReport} disabled={exporting}
            className="rounded-md border border-cyan-400/30 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-400/10 disabled:opacity-50">
            {exporting ? "Preparing report…" : "↓ Export report"}
          </button>}
          <button onClick={loadWorkspace} disabled={workspaceLoading}
            className="rounded-md border border-line px-3 py-1.5 text-xs text-slate-300 hover:bg-ink disabled:opacity-50">
            {workspaceLoading ? "Refreshing…" : "↻ Refresh data"}
          </button>
        </div>
      </div>

      <StatCards stats={stats} />
      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
        <span>{error}</span>
        <button onClick={() => setError("")} className="text-xs underline underline-offset-2">Dismiss</button>
      </div>}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-xl border border-line bg-panel p-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <div><h2 className="font-semibold text-white">Global infrastructure map</h2><p className="mt-1 text-xs text-slate-500">Select a node to include it in a custom failure scenario.</p></div>
              <span className="rounded-full border border-line px-2.5 py-1 text-[10px] uppercase tracking-wider text-slate-400">{infra.nodes.length} nodes · {infra.edges.length} links</span>
            </div>
            <InfraMap infra={infra} result={result} highlightRoute={route} selected={picked} onNodeClick={toggleNode} />
          </div>

          {result?.incident && (
            <div className="rounded-xl border border-cyan-400/30 bg-cyan-400/5 p-4 text-sm">
              <p className="text-xs uppercase tracking-wider text-cyan-300">Historical replay · {result.incident.date}</p>
              <p className="mt-1 font-semibold text-white">{result.incident.title}</p>
              <p className="mt-1 text-slate-300"><b>What really happened:</b> {result.incident.recovery}</p>
              <p className="mt-1 text-xs text-slate-400">{result.scenario.description} Numbers below come from DIA's illustrative network, not the real event.</p>
            </div>
          )}
          {result && <RecoveryTimeline result={result} spec={spec} />}
          {result && <div className="grid gap-5 md:grid-cols-2">
            <RoutesPanel result={result} infra={infra} shown={route} onShow={setRoute} />
            <Recommendations recs={result.recommendations} />
          </div>}
        </div>
        <div className="space-y-5">
          <Simulator infra={infra} scenarios={scenarios} onRun={run} onReset={reset} loading={loading} picked={picked} setPicked={setPicked} />
          <ThreatPanel result={result} />
        </div>
      </div>
    </section>
  );
}

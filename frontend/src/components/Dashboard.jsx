import { useEffect, useState } from "react";
import { api } from "../api.js";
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
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.infrastructure(), api.scenarios(), api.stats()])
      .then(([i, s, st]) => { setInfra(i); setScenarios(s); setStats(st); })
      .catch((e) => setError(`Cannot reach the DIA backend (${e.message}). Start it with: uvicorn main:app --port 8000`));
  }, []);
  useEffect(() => { if (injected?.result) { setResult(injected.result); setRoute(null); } }, [injected]);

  const run = async (spec) => {
    setLoading(true); setError(""); setRoute(null); setSpec(spec);
    try { setResult(await api.simulate(spec)); } catch (e) { setError(e.message); }
    setLoading(false);
  };
  const reset = () => { setResult(null); setRoute(null); setPicked([]); setError(""); };
  const toggleNode = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  if (!infra) return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      {error ? <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-300">{error}</div>
        : <p className="text-slate-400">Loading infrastructure…</p>}
    </div>);

  return (
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-6">
      <StatCards stats={stats} />
      {error && <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-xl border border-line bg-panel p-3">
            <InfraMap infra={infra} result={result} highlightRoute={route} selected={picked} onNodeClick={toggleNode} />
          </div>
          {result?.incident && (
            <div className="rounded-xl border border-accent/40 bg-accent/10 p-4 text-sm">
              <p className="text-xs uppercase tracking-wider text-accent">Historical replay · {result.incident.date}</p>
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
    </main>
  );
}

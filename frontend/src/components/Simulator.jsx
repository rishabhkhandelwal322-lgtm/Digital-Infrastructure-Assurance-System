import { useState } from "react";

const TYPES = ["cable_cut", "natural_disaster", "cyberattack", "power_outage", "node_outage"];

export default function Simulator({ infra, scenarios, onRun, onReset, loading, picked, setPicked }) {
  const [mode, setMode] = useState("preset");
  const [scenarioId, setScenarioId] = useState("");
  const [type, setType] = useState("cable_cut");
  const [region, setRegion] = useState("");
  const [edgeId, setEdgeId] = useState("");
  const [nodeId, setNodeId] = useState("");
  const [edgeSel, setEdgeSel] = useState([]);

  const sc = scenarios.find((s) => s.id === scenarioId);
  const add = (list, setList, v) => v && !list.includes(v) && setList([...list, v]);
  const rm = (list, setList, v) => setList(list.filter((x) => x !== v));
  const canRun = mode === "preset" ? !!scenarioId : picked.length || edgeSel.length || region;

  const run = () =>
    onRun(mode === "preset" ? { scenario_id: scenarioId }
      : { name: "Custom scenario", type, failed_nodes: picked, failed_edges: edgeSel, region: region || undefined });

  const sel = "w-full rounded-md border border-line bg-ink px-3 py-2 text-sm";
  const chip = (id, label, onX) => (
    <span key={id} className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-xs text-red-300">
      {label}<button onClick={onX} className="hover:text-white">×</button>
    </span>
  );

  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <h3 className="mb-3 font-semibold text-white">Crisis simulator</h3>
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-ink p-1 text-sm">
        {[["preset", "Preset scenarios"], ["custom", "Custom failure"]].map(([id, l]) => (
          <button key={id} onClick={() => setMode(id)} className={`rounded-md py-1.5 ${mode === id ? "bg-accent/20 text-accent" : "text-slate-400"}`}>{l}</button>
        ))}
      </div>

      {mode === "preset" ? (
        <>
          <select className={sel} value={scenarioId} onChange={(e) => setScenarioId(e.target.value)}>
            <option value="">Select a scenario…</option>
            {scenarios.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {sc && <p className="mt-2 text-xs text-slate-400">{sc.description}</p>}
        </>
      ) : (
        <div className="space-y-3">
          <select className={sel} value={type} onChange={(e) => setType(e.target.value)}>
            {TYPES.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
          </select>
          <div>
            <select className={sel} value={nodeId} onChange={(e) => { add(picked, setPicked, e.target.value); setNodeId(""); }}>
              <option value="">Add failed node (or click map)…</option>
              {infra.nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
            </select>
            <div className="mt-2 flex flex-wrap gap-1">{picked.map((n) => chip(n, n.toUpperCase(), () => rm(picked, setPicked, n)))}</div>
          </div>
          <div>
            <select className={sel} value={edgeId} onChange={(e) => { add(edgeSel, setEdgeSel, e.target.value); setEdgeId(""); }}>
              <option value="">Add failed link…</option>
              {infra.edges.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
            <div className="mt-2 flex flex-wrap gap-1">{edgeSel.map((e) => chip(e, e, () => rm(edgeSel, setEdgeSel, e)))}</div>
          </div>
          <select className={sel} value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">Or take a whole region offline…</option>
            {infra.regions.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <button disabled={!canRun || loading} onClick={run}
          className="flex-1 rounded-md bg-red-500 py-2 font-semibold text-white disabled:opacity-40">{loading ? "Simulating…" : "Run simulation"}</button>
        <button onClick={() => { setScenarioId(""); setEdgeSel([]); setRegion(""); onReset(); }}
          className="rounded-md border border-line px-4 py-2 text-sm text-slate-300 hover:bg-ink">Reset</button>
      </div>
    </div>
  );
}

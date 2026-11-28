import { useState } from "react";

const TYPES = [
  ["cable_cut", "Submarine / terrestrial cable cut"],
  ["natural_disaster", "Natural disaster"],
  ["cyberattack", "Cyberattack"],
  ["power_outage", "Power outage"],
  ["node_outage", "Critical hub outage"],
];

export default function Simulator({
  infra, scenarios, onRun, onReset, loading, picked = [], setPicked,
}) {
  const [mode, setMode] = useState("preset");
  const [scenarioId, setScenarioId] = useState("");
  const [type, setType] = useState("cable_cut");
  const [region, setRegion] = useState("");
  const [edgeId, setEdgeId] = useState("");
  const [nodeId, setNodeId] = useState("");
  const [edgeSel, setEdgeSel] = useState([]);

  const sc = scenarios.find((s) => s.id === scenarioId);
  const add = (list, setList, value) => {
    if (value && !list.includes(value)) setList([...list, value]);
  };
  const remove = (list, setList, value) => setList(list.filter((item) => item !== value));
  const canRun = mode === "preset"
    ? Boolean(scenarioId)
    : Boolean(picked.length || edgeSel.length || region);

  const run = () => {
    if (!canRun || loading) return;
    onRun(
      mode === "preset"
        ? { scenario_id: scenarioId }
        : {
            name: "Custom scenario",
            type,
            failed_nodes: picked,
            failed_edges: edgeSel,
            region: region || undefined,
          }
    );
  };

  const reset = () => {
    setScenarioId("");
    setType("cable_cut");
    setRegion("");
    setEdgeId("");
    setNodeId("");
    setEdgeSel([]);
    setPicked?.([]);
    onReset();
  };

  const selectClass = "w-full rounded-md border border-line bg-ink px-3 py-2 text-sm text-slate-200";
  const chip = (id, label, onRemove) => (
    <span key={id} className="inline-flex items-center gap-1 rounded-full border border-red-400/20 bg-red-500/10 px-2.5 py-1 text-xs text-red-300">
      {label}
      <button type="button" aria-label={`Remove ${label}`} onClick={onRemove} className="ml-1 hover:text-white">×</button>
    </span>
  );

  return (
    <section className="rounded-xl border border-line bg-panel p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-white">Crisis simulator</h3>
          <p className="mt-1 text-xs text-slate-500">Model an outage and inspect its network impact.</p>
        </div>
        <span className="rounded-md border border-line px-2 py-1 text-[10px] uppercase tracking-wider text-slate-400">Scenario lab</span>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-ink p-1 text-sm">
        {[["preset", "Preset scenarios"], ["custom", "Custom failure"]].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            aria-pressed={mode === id}
            className={`rounded-md py-2 transition ${mode === id ? "bg-accent/20 font-semibold text-accent" : "text-slate-400 hover:text-white"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "preset" ? (
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-400">Choose a predefined event</label>
          <select className={selectClass} value={scenarioId} onChange={(event) => setScenarioId(event.target.value)}>
            <option value="">Select a scenario…</option>
            {scenarios.map((scenario) => (
              <option key={scenario.id} value={scenario.id}>{scenario.name}</option>
            ))}
          </select>
          {sc && (
            <div className="mt-3 rounded-lg border border-line bg-ink/60 p-3">
              <p className="text-xs font-semibold text-slate-200">{sc.name}</p>
              <p className="mt-1 text-xs leading-5 text-slate-400">{sc.description}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Failure type</label>
            <select className={selectClass} value={type} onChange={(event) => setType(event.target.value)}>
              {TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Failed hubs</label>
            <select
              className={selectClass}
              value={nodeId}
              onChange={(event) => {
                add(picked, setPicked, event.target.value);
                setNodeId("");
              }}
            >
              <option value="">Add a hub, or click a node on the map…</option>
              {infra.nodes.map((node) => (
                <option key={node.id} value={node.id} disabled={picked.includes(node.id)}>{node.name}</option>
              ))}
            </select>
            <div className="mt-2 flex min-h-7 flex-wrap gap-1.5">
              {picked.map((node) => chip(node, node.toUpperCase(), () => remove(picked, setPicked, node)))}
              {!picked.length && <span className="text-[11px] text-slate-600">No hubs selected</span>}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Failed links</label>
            <select
              className={selectClass}
              value={edgeId}
              onChange={(event) => {
                add(edgeSel, setEdgeSel, event.target.value);
                setEdgeId("");
              }}
            >
              <option value="">Add a network link…</option>
              {infra.edges.map((edge) => (
                <option key={edge.id} value={edge.id} disabled={edgeSel.includes(edge.id)}>{edge.name}</option>
              ))}
            </select>
            <div className="mt-2 flex min-h-7 flex-wrap gap-1.5">
              {edgeSel.map((edge) => chip(edge, edge, () => remove(edgeSel, setEdgeSel, edge)))}
              {!edgeSel.length && <span className="text-[11px] text-slate-600">No links selected</span>}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Affected region (optional)</label>
            <select className={selectClass} value={region} onChange={(event) => setRegion(event.target.value)}>
              <option value="">No region-wide outage</option>
              {infra.regions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <p className="rounded-md border border-sky-400/10 bg-sky-400/5 p-2.5 text-[11px] leading-5 text-slate-400">
            Tip: You can select hubs here or click nodes directly on the network map. Selected hubs are highlighted in green.
          </p>
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={!canRun || loading}
          onClick={run}
          className="flex-1 rounded-md bg-red-500 py-2.5 text-sm font-semibold text-white transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? "Simulating…" : "Run simulation"}
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={reset}
          className="rounded-md border border-line px-4 py-2 text-sm text-slate-300 hover:bg-ink disabled:opacity-40"
        >
          Reset
        </button>
      </div>
      {mode === "custom" && !canRun && (
        <p className="mt-2 text-center text-[11px] text-slate-500">Select at least one hub, link or region to enable simulation.</p>
      )}
    </section>
  );
}

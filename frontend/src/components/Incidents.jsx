import { useEffect, useMemo, useState } from "react";
import { api, download, CATEGORY_LABEL } from "../api.js";

const CAT_COLOR = {
  cable_cut: "bg-sky-500/15 text-sky-300", natural_disaster: "bg-amber-500/15 text-amber-300",
  power_outage: "bg-yellow-500/15 text-yellow-300", cloud_outage: "bg-violet-500/15 text-violet-300",
  software_failure: "bg-fuchsia-500/15 text-fuchsia-300", routing_failure: "bg-pink-500/15 text-pink-300",
  sabotage_suspected: "bg-red-500/15 text-red-300",
};
const fmtDays = (d) => (d == null ? "not reported" : d < 1 ? `${Math.round(d * 24 * 10) / 10} h` : `${d} day${d === 1 ? "" : "s"}`);

export default function Incidents({ onReplay }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [openId, setOpenId] = useState(null);
  const [busy, setBusy] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    setError("");
    try { setData(await api.incidents()); }
    catch (e) { setError(`Cannot load the incident library: ${e.message}`); }
    finally { setRefreshing(false); }
  };
  useEffect(() => { load(); }, []);

  const cats = useMemo(() => [...new Set((data?.incidents || []).map((i) => i.category))].sort(), [data]);
  const list = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (data?.incidents || [])
      .filter((i) => filter === "all" || i.category === filter)
      .filter((i) => !term || [i.title, i.summary, i.location?.name, i.cause, i.date, CATEGORY_LABEL[i.category]]
        .filter(Boolean).join(" ").toLowerCase().includes(term))
      .sort((a, b) => sort === "oldest" ? String(a.date).localeCompare(String(b.date)) : String(b.date).localeCompare(String(a.date)));
  }, [data, filter, query, sort]);
  const maxDays = Math.max(1, ...(data?.incidents || []).map((i) => i.recovery_days || 0));

  const replay = async (id) => {
    setBusy(id); setError("");
    try { onReplay(await api.replay(id)); }
    catch (e) { setError(e.message); }
    finally { setBusy(""); }
  };
  const report = async (id) => {
    setBusy(`report:${id}`); setError("");
    try { download(`DIA-report-${id}.md`, await api.incidentReport(id)); }
    catch (e) { setError(`Could not download report: ${e.message}`); }
    finally { setBusy(""); }
  };

  if (!data) return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      {error ? <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-300">
        <p>{error}</p><button onClick={load} disabled={refreshing} className="mt-4 rounded-md bg-cyan-400 px-4 py-2 font-semibold text-slate-950 disabled:opacity-50">{refreshing ? "Retrying…" : "Retry"}</button>
      </div> : <p className="text-slate-400">Loading incident intelligence…</p>}
    </div>
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">Incident intelligence</p>
          <h1 className="mt-1 text-2xl font-bold text-white">Real-world incident library</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
            {data.incidents.length} researched outages, 2006–2025. Explore public incident summaries and source links. Replay runs a comparable failure on DIA's illustrative network; it is an analogy, not a recreation of real-world numbers.
          </p>
        </div>
        <button onClick={load} disabled={refreshing} className="rounded-md border border-line px-3 py-2 text-xs text-slate-300 hover:bg-ink disabled:opacity-50">{refreshing ? "Refreshing…" : "↻ Refresh library"}</button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-400">Search incidents</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title, location, cause or summary…"
            className="w-full rounded-lg border border-line bg-panel px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-400">Sort by date</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="w-full rounded-lg border border-line bg-panel px-3 py-2.5 text-sm text-slate-100 sm:min-w-36">
            <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {["all", ...cats].map((c) => (
          <button key={c} onClick={() => setFilter(c)}
            className={`rounded-full border px-3 py-1.5 text-xs transition ${filter === c ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-300" : "border-line text-slate-400 hover:text-white"}`}>
            {c === "all" ? "All categories" : CATEGORY_LABEL[c] || c}
          </button>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
        <span>Showing <b className="text-slate-300">{list.length}</b> of {data.incidents.length} incidents</span>
        {(query || filter !== "all") && <button onClick={() => { setQuery(""); setFilter("all"); }} className="text-cyan-300 hover:underline">Clear filters</button>}
      </div>
      {error && <div role="alert" className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}

      {list.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line bg-panel/50 px-5 py-12 text-center">
          <p className="font-semibold text-slate-200">No matching incidents</p>
          <p className="mt-1 text-sm text-slate-500">Try another search term or clear the selected category.</p>
          <button onClick={() => { setQuery(""); setFilter("all"); }} className="mt-4 text-xs font-semibold text-cyan-300 hover:underline">Clear search and filters</button>
        </div>
      ) : (
        <ol className="relative mt-6 border-l border-line pl-6">
          {list.map((i) => {
            const open = openId === i.id;
            return (
              <li key={i.id} className="mb-5">
                <span className="absolute -left-[7px] mt-5 h-3.5 w-3.5 rounded-full border-2 border-ink bg-cyan-400" />
                <article className="rounded-xl border border-line bg-panel p-4 transition hover:border-slate-600">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-slate-400">{i.date}</span>
                    <span className={`rounded-full px-2 py-0.5 ${CAT_COLOR[i.category] || "bg-slate-500/15 text-slate-300"}`}>{CATEGORY_LABEL[i.category] || i.category}</span>
                    <span className="text-slate-500">{i.location?.name || "Location not specified"}</span>
                  </div>
                  <h2 className="mt-1.5 text-lg font-semibold text-white">{i.title}</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-300">{i.summary}</p>

                  <div className="mt-3 flex items-center gap-3 text-xs text-slate-400">
                    <span className="w-28 shrink-0">Time to restore</span>
                    <div className="h-1.5 flex-1 rounded-full bg-ink">
                      <div className="h-full rounded-full bg-amber-400" style={{ width: `${i.recovery_days ? Math.max(2, Math.sqrt(i.recovery_days / maxDays) * 100) : 0}%` }} />
                    </div>
                    <span className="w-24 shrink-0 text-right text-slate-300">{fmtDays(i.recovery_days)}</span>
                  </div>

                  {open && (
                    <div className="mt-4 grid gap-4 border-t border-line pt-4 text-sm md:grid-cols-2">
                      <div>
                        <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Cause</h3>
                        <p className="text-slate-300">{i.cause}</p>
                        <h3 className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Impact</h3>
                        <ul className="list-disc space-y-1 pl-4 text-slate-300">{(i.impact || []).map((x) => <li key={x}>{x}</li>)}</ul>
                        <h3 className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Recovery</h3>
                        <p className="text-slate-300">{i.recovery}</p>
                      </div>
                      <div>
                        <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Lessons for resilience</h3>
                        <ul className="list-disc space-y-1 pl-4 text-slate-300">{(i.lessons || []).map((x) => <li key={x}>{x}</li>)}</ul>
                        <h3 className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Sources</h3>
                        <ul className="space-y-1">{(i.sources || []).map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="text-cyan-300 hover:underline">{s.title} ↗</a></li>)}</ul>
                        <h3 className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">How DIA models it</h3>
                        <p className="text-slate-400">{i.replay ? i.replay.note : i.replay_note}</p>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button onClick={() => setOpenId(open ? null : i.id)} aria-expanded={open}
                      className="rounded-md border border-line px-3 py-1.5 text-xs text-slate-300 hover:bg-ink">{open ? "Hide details" : "Details & sources"}</button>
                    {i.replay ? (
                      <>
                        <button disabled={busy === i.id} onClick={() => replay(i.id)}
                          className="rounded-md bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50">
                          {busy === i.id ? "Simulating…" : "Replay on the map"}
                        </button>
                        <button disabled={busy === `report:${i.id}`} onClick={() => report(i.id)}
                          className="rounded-md border border-line px-3 py-1.5 text-xs text-slate-300 hover:bg-ink disabled:opacity-50">
                          {busy === `report:${i.id}` ? "Preparing…" : "↓ Download report"}
                        </button>
                      </>
                    ) : <span className="self-center text-xs text-slate-500">Logical outage — physical replay unavailable</span>}
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </main>
  );
}

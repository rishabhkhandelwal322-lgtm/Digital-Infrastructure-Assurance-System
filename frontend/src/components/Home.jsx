const FEATURES = [
  ["Failure simulation", "Cut cables, knock out hubs, or trigger regional disasters and cyberattacks on a global network graph."],
  ["Impact mapping", "Instantly see which regions, hubs and users lose connectivity."],
  ["Alternative routes", "NetworkX finds the best surviving paths, with latency and congestion estimates."],
  ["Threat scoring", "Explainable 0-100 score built from capacity, users, traffic, latency and congestion."],
  ["Recovery playbook", "Prioritised, plain-language recommended actions for responders."],
  ["Resilience lab", "Monte Carlo stress tests and hub criticality ranking reveal weak points before something breaks."],
  ["Real incident replays", "11 researched outages (2006-2025) with sources, replayed on the model with repair-time estimates."],
  ["Exportable reports", "Download a Markdown incident report for any simulation to share with responders."],
];
const STEPS = ["Choose a crisis scenario", "Simulate the failure", "Review impact & new routes", "Act on recommendations"];

export default function Home({ onLaunch, onIncidents }) {
  return (
    <main>
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,.18),transparent_60%)]" />
        <div className="relative mx-auto max-w-5xl px-4 py-24 text-center">
          <p className="mb-4 inline-block rounded-full border border-accent/40 px-3 py-1 text-xs text-accent">AI-powered resilience prototype</p>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">What happens when the internet's backbone breaks?</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-400">
            DIA simulates failures in global digital infrastructure, finds affected regions, reroutes traffic,
            scores the threat and recommends recovery actions.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <button onClick={onLaunch} className="rounded-lg bg-accent px-6 py-3 font-semibold text-ink hover:brightness-110">Launch dashboard</button>
            <button onClick={onIncidents} className="rounded-lg border border-line px-6 py-3 font-medium text-slate-300 hover:bg-panel">Explore real incidents</button>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="mb-8 text-center text-2xl font-bold text-white">Capabilities</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([t, d]) => (
            <div key={t} className="rounded-xl border border-line bg-panel p-5">
              <h3 className="font-semibold text-white">{t}</h3><p className="mt-2 text-sm text-slate-400">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <section id="how" className="mx-auto max-w-5xl px-4 pb-20">
        <h2 className="mb-8 text-center text-2xl font-bold text-white">How it works</h2>
        <ol className="grid gap-4 sm:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s} className="rounded-xl border border-line bg-panel p-5 text-center">
              <div className="mx-auto mb-3 grid h-9 w-9 place-items-center rounded-full bg-accent/20 font-bold text-accent">{i + 1}</div>
              <p className="text-sm text-slate-300">{s}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-center text-sm text-slate-500">
          Prototype note: all capacities, cables and user counts are illustrative - we do not claim to monitor live global infrastructure.
        </p>
      </section>
    </main>
  );
}

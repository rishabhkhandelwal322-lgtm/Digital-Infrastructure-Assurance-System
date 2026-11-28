export default function Navbar({ view, setView }) {
  const tab = (id, label) => (
    <button onClick={() => setView(id)}
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${view === id ? "bg-accent/15 text-accent" : "text-slate-400 hover:text-white"}`}>
      {label}
    </button>
  );
  return (
    <header className="sticky top-0 z-[1000] border-b border-line bg-ink/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <button onClick={() => setView("home")} className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent/20 font-bold text-accent">D</span>
          <span className="font-semibold text-white">DIA <span className="hidden text-slate-400 sm:inline">· Digital Infrastructure Assurance</span></span>
        </button>
        <nav className="flex flex-wrap justify-end gap-1">{tab("home", "Home")}{tab("dashboard", "Simulator")}{tab("incidents", "Incidents")}{tab("lab", "Resilience lab")}</nav>
      </div>
    </header>
  );
}

const ITEMS = [
  ["home", "Overview", "⌂"],
  ["dashboard", "Simulator", "⌁"],
  ["network", "Network map", "◎"],
  ["incidents", "Incidents", "◷"],
  ["lab", "Resilience lab", "⌘"],
];

export default function Navbar({ view, setView }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button onClick={() => setView("home")} className="brand" aria-label="DIA home">
          <span className="brand-mark">D<span>.</span></span>
          <span className="brand-copy"><strong>DIA</strong><small>INFRASTRUCTURE ASSURANCE</small></span>
        </button>
        <nav className="main-nav" aria-label="Main navigation">
          {ITEMS.map(([id, label, icon]) => (
            <button key={id} onClick={() => { setView(id); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              className={`nav-link ${view === id ? "active" : ""}`} aria-current={view === id ? "page" : undefined}>
              <span className="nav-icon" aria-hidden="true">{icon}</span>{label}
            </button>
          ))}
        </nav>
        <div className="topbar-meta"><span className="status-dot" /> SYSTEM READY</div>
      </div>
    </header>
  );
}

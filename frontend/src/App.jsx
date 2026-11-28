import { useState } from "react";
import Navbar from "./components/Navbar.jsx";
import Home from "./components/Home.jsx";
import Dashboard from "./components/Dashboard.jsx";
import Incidents from "./components/Incidents.jsx";
import Lab from "./components/Lab.jsx";
import NetworkIntelligence from "./components/NetworkIntelligence.jsx";

const PAGE_META = {
  home: { eyebrow: "COMMAND CENTER", title: "Infrastructure assurance" },
  dashboard: { eyebrow: "LIVE WORKSPACE", title: "Network simulator" },
  network: { eyebrow: "NETWORK INTELLIGENCE", title: "Domestic & global connectivity" },
  incidents: { eyebrow: "INTELLIGENCE LIBRARY", title: "Incident intelligence" },
  lab: { eyebrow: "RESILIENCE ENGINEERING", title: "Resilience laboratory" },
};

export default function App() {
  const [view, setView] = useState("home");
  const [injected, setInjected] = useState(null);

  const openInDashboard = (result) => {
    setInjected({ result, at: Date.now() });
    setView("dashboard");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="app-shell min-h-screen">
      <Navbar view={view} setView={setView} />
      <main className="page-frame">
        <div className="page-heading">
          <div>
            <p className="eyebrow">{PAGE_META[view].eyebrow}</p>
            <h1>{PAGE_META[view].title}</h1>
          </div>
          <div className="environment-pill"><span className="status-dot" /> Prototype environment</div>
        </div>
        {view === "home" && <Home onLaunch={() => setView("dashboard")} onNetwork={() => setView("network")} onIncidents={() => setView("incidents")} />}
        {view === "dashboard" && <Dashboard injected={injected} />}
        {view === "network" && <NetworkIntelligence />}
        {view === "incidents" && <Incidents onReplay={openInDashboard} />}
        {view === "lab" && <Lab />}
      </main>
      <footer className="app-footer">
        <span><strong>DIA</strong> · Digital Infrastructure Assurance</span>
        <span>Illustrative network model · Not live global monitoring</span>
      </footer>
    </div>
  );
}

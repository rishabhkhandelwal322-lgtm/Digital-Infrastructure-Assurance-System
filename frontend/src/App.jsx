import { useState } from "react";
import Navbar from "./components/Navbar.jsx";
import Home from "./components/Home.jsx";
import Dashboard from "./components/Dashboard.jsx";
import Incidents from "./components/Incidents.jsx";
import Lab from "./components/Lab.jsx";

export default function App() {
  const [view, setView] = useState("home");
  const [injected, setInjected] = useState(null); // a replay result sent from the Incidents page

  const openInDashboard = (result) => { setInjected({ result, at: Date.now() }); setView("dashboard"); window.scrollTo(0, 0); };

  return (
    <div className="min-h-screen">
      <Navbar view={view} setView={setView} />
      {view === "home" && <Home onLaunch={() => setView("dashboard")} onIncidents={() => setView("incidents")} />}
      {view === "dashboard" && <Dashboard injected={injected} />}
      {view === "incidents" && <Incidents onReplay={openInDashboard} />}
      {view === "lab" && <Lab />}
      <footer className="border-t border-line py-6 text-center text-xs text-slate-500">
        DIA prototype · network data is illustrative, not live monitoring · historical incidents are real and cited.
      </footer>
    </div>
  );
}

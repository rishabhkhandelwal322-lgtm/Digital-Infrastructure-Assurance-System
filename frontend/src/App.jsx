import { useState } from "react";
import Navbar from "./components/Navbar.jsx";
import Home from "./components/Home.jsx";
import Dashboard from "./components/Dashboard.jsx";

export default function App() {
  const [view, setView] = useState("home");
  return (
    <div className="min-h-screen">
      <Navbar view={view} setView={setView} />
      {view === "home" ? <Home onLaunch={() => setView("dashboard")} /> : <Dashboard />}
      <footer className="border-t border-line py-6 text-center text-xs text-slate-500">
        DIA prototype · uses illustrative infrastructure data, not live monitoring of global infrastructure.
      </footer>
    </div>
  );
}

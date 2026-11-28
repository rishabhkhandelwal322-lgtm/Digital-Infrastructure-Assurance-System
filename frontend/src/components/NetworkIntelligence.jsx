import { useMemo, useState } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip } from "react-leaflet";

const NODES = [
  { id: "mumbai", name: "Mumbai / Navi Mumbai", region: "Maharashtra", kind: "Cable landing + data centre + IXP", lat: 19.076, lon: 72.878, note: "Major international cable landing and data-centre market. Listed as a live NIXI node in TRAI\u2019s 2022 location table.", basis: "PIB / MeitY, 18 Mar 2026; TRAI 2022" },
  { id: "chennai", name: "Chennai", region: "Tamil Nadu", kind: "Cable landing + data centre + IXP", lat: 13.083, lon: 80.270, note: "International cable landing city and major data-centre market. Listed as a live NIXI node in TRAI\u2019s 2022 location table.", basis: "PIB / MeitY, 18 Mar 2026; TRAI 2022" },
  { id: "kochi", name: "Kochi", region: "Kerala", kind: "Cable landing area", lat: 9.931, lon: 76.267, note: "Recognised submarine cable landing city.", basis: "TRAI recommendations" },
  { id: "tuticorin", name: "Thoothukudi (Tuticorin)", region: "Tamil Nadu", kind: "Cable landing area", lat: 8.764, lon: 78.134, note: "Recognised submarine cable landing city.", basis: "TRAI recommendations" },
  { id: "thiruvananthapuram", name: "Thiruvananthapuram", region: "Kerala", kind: "Cable landing area", lat: 8.524, lon: 76.936, note: "Recognised submarine cable landing city.", basis: "TRAI recommendations" },
  { id: "delhi", name: "Delhi NCR", region: "Delhi", kind: "Data centre + backbone hub", lat: 28.614, lon: 77.209, note: "Major data-centre market; the Government also operates National Data Centre infrastructure in Delhi.", basis: "PIB / MeitY, 18 Mar 2026" },
  { id: "bengaluru", name: "Bengaluru", region: "Karnataka", kind: "Data centre + IXP hub", lat: 12.972, lon: 77.595, note: "Major data-centre market identified by MeitY; also listed as a live NIXI node in TRAI\u2019s 2022 location table.", basis: "PIB / MeitY, 18 Mar 2026; TRAI 2022" },
  { id: "hyderabad", name: "Hyderabad", region: "Telangana", kind: "Data centre + IXP hub", lat: 17.385, lon: 78.487, note: "Major data-centre market identified by MeitY; also listed as a live NIXI node in TRAI\u2019s 2022 location table.", basis: "PIB / MeitY, 18 Mar 2026; TRAI 2022" },
  { id: "kolkata", name: "Kolkata", region: "West Bengal", kind: "Data centre market", lat: 22.572, lon: 88.364, note: "Listed among other Indian data-centre markets in the Government of India release.", basis: "PIB / MeitY, 18 Mar 2026" },
  { id: "pune", name: "Pune", region: "Maharashtra", kind: "Backbone / data-centre market", lat: 18.520, lon: 73.856, note: "Illustrative domestic network hub for the model; not a claim about a specific fibre route.", basis: "Geographic hub used in this model" },
  { id: "bhopal", name: "Bhopal", region: "Madhya Pradesh", kind: "Regional network context", lat: 23.259, lon: 77.412, note: "A regional city point used to illustrate how national backbone corridors can extend inland. No facility is pinned here.", basis: "City-level model point" },
  { id: "indore", name: "Indore", region: "Madhya Pradesh", kind: "Regional network context", lat: 22.720, lon: 75.858, note: "A regional city point used to illustrate inland connectivity. No facility is pinned here.", basis: "City-level model point" },
  { id: "ahmedabad", name: "Ahmedabad", region: "Gujarat", kind: "Regional network context", lat: 23.023, lon: 72.571, note: "A regional city point used to illustrate a western inland backbone corridor. No facility is pinned here.", basis: "City-level model point" },
  { id: "jaipur", name: "Jaipur", region: "Rajasthan", kind: "Regional network context", lat: 26.912, lon: 75.787, note: "A regional city point used to illustrate a northwest inland backbone corridor. No facility is pinned here.", basis: "City-level model point" },
  { id: "singapore", name: "Singapore", region: "Southeast Asia", kind: "Global interconnection gateway", lat: 1.352, lon: 103.820, note: "Regional subsea cable and internet interconnection hub. The line shown is an illustrative corridor.", basis: "Regional gateway context" },
  { id: "fujairah", name: "Fujairah / UAE", region: "Middle East", kind: "Global interconnection gateway", lat: 25.128, lon: 56.326, note: "Regional gateway location used to illustrate westbound connectivity; not a mapped cable route.", basis: "Regional gateway context" },
  { id: "marseille", name: "Marseille", region: "Europe", kind: "Global interconnection gateway", lat: 43.296, lon: 5.370, note: "European Mediterranean interconnection gateway used for route context.", basis: "Regional gateway context" },
  { id: "london", name: "London", region: "Europe", kind: "Global internet exchange", lat: 51.507, lon: -0.128, note: "Major European internet exchange ecosystem.", basis: "Regional gateway context" },
  { id: "mombasa", name: "Mombasa", region: "East Africa", kind: "Global interconnection gateway", lat: -4.043, lon: 39.668, note: "East African subsea connectivity gateway used for route context.", basis: "Regional gateway context" },
  { id: "colombo", name: "Colombo", region: "Sri Lanka", kind: "Regional interconnection gateway", lat: 6.927, lon: 79.862, note: "Nearby regional gateway used for an illustrative southern corridor.", basis: "Regional gateway context" },

  { id: "hongkong", name: "Hong Kong", region: "East Asia", kind: "Global interconnection gateway", lat: 22.319, lon: 114.169, note: "Major Asia-Pacific interconnection and submarine cable hub; corridor shown for regional context.", basis: "Regional gateway context" },
  { id: "tokyo", name: "Tokyo", region: "East Asia", kind: "Global internet exchange", lat: 35.676, lon: 139.650, note: "Major East Asian internet and cloud interconnection market.", basis: "Regional gateway context" },
  { id: "frankfurt", name: "Frankfurt", region: "Central Europe", kind: "Global internet exchange", lat: 50.110, lon: 8.682, note: "Major European internet exchange and data-centre market.", basis: "Regional gateway context" },
  { id: "amsterdam", name: "Amsterdam", region: "Western Europe", kind: "Global internet exchange", lat: 52.368, lon: 4.904, note: "Major European internet exchange ecosystem.", basis: "Regional gateway context" },
  { id: "newyork", name: "New York", region: "North America", kind: "Global interconnection gateway", lat: 40.713, lon: -74.006, note: "North American connectivity and data-centre market used for global route context.", basis: "Regional gateway context" },
  { id: "losangeles", name: "Los Angeles", region: "North America", kind: "Global interconnection gateway", lat: 34.052, lon: -118.244, note: "Pacific-facing North American connectivity gateway.", basis: "Regional gateway context" },
  { id: "saopaulo", name: "São Paulo", region: "South America", kind: "Global interconnection gateway", lat: -23.551, lon: -46.633, note: "Major South American internet and data-centre market.", basis: "Regional gateway context" },
  { id: "johannesburg", name: "Johannesburg", region: "Southern Africa", kind: "Global interconnection gateway", lat: -26.204, lon: 28.047, note: "Southern African network and data-centre hub.", basis: "Regional gateway context" },
  { id: "sydney", name: "Sydney", region: "Oceania", kind: "Global interconnection gateway", lat: -33.869, lon: 151.209, note: "Major Oceania connectivity and data-centre market.", basis: "Regional gateway context" },
];

const LINKS = [
  ["delhi","jaipur","Northwest backbone corridor","domestic"], ["jaipur","ahmedabad","West backbone corridor","domestic"],
  ["ahmedabad","mumbai","West coast corridor","domestic"], ["delhi","bhopal","Central backbone corridor","domestic"],
  ["bhopal","indore","Central India corridor","domestic"], ["indore","mumbai","Central-west corridor","domestic"],
  ["mumbai","pune","Western regional corridor","domestic"], ["pune","bengaluru","Southwest corridor","domestic"],
  ["bengaluru","chennai","Southern corridor","domestic"], ["bengaluru","hyderabad","Deccan corridor","domestic"],
  ["hyderabad","chennai","Southeast corridor","domestic"], ["delhi","kolkata","North-east corridor","domestic"],
  ["kolkata","hyderabad","East-central corridor","domestic"], ["chennai","tuticorin","Tamil Nadu coastal corridor","domestic"],
  ["chennai","kochi","Southern coastal corridor","domestic"], ["kochi","thiruvananthapuram","Kerala coastal corridor","domestic"],
  ["mumbai","fujairah","Westbound international corridor","global"], ["fujairah","marseille","Middle East–Europe corridor","global"],
  ["marseille","london","European backbone corridor","global"], ["chennai","singapore","Southeast Asia international corridor","global"],
  ["mumbai","mombasa","Western Indian Ocean corridor","global"], ["chennai","colombo","Sri Lanka regional corridor","global"],

  ["singapore","hongkong","Asia-Pacific corridor","global"], ["hongkong","tokyo","East Asia corridor","global"],
  ["fujairah","frankfurt","Middle East–Central Europe corridor","global"], ["frankfurt","amsterdam","European exchange corridor","global"],
  ["london","newyork","Transatlantic corridor","global"], ["newyork","losangeles","North American backbone corridor","global"],
  ["mombasa","johannesburg","East-to-Southern Africa corridor","global"], ["singapore","sydney","Southeast Asia–Oceania corridor","global"],
  ["mombasa","saopaulo","South Atlantic context corridor","global"],
];

const CABLES = [
  { name: "India Europe Xpress (IEX)", landing: "Mumbai", status: "Under commissioning", date: "18 Mar 2026" },
  { name: "SEA-ME-WE 6", landing: "Mumbai and Chennai", status: "Under commissioning", date: "18 Mar 2026" },
  { name: "2Africa", landing: "Mumbai", status: "Under commissioning", date: "18 Mar 2026" },
  { name: "Raman Cable", landing: "Mumbai", status: "Under commissioning", date: "18 Mar 2026" },
];

const STATUS = {
  healthy: { label: "Normal", color: "#39c99a" },
  elevated: { label: "Elevated", color: "#e9ae54" },
  watch: { label: "Watch", color: "#5bbce8" },
};
const DEMO_STATUS = ["healthy","elevated","watch","healthy","healthy","elevated","healthy","watch","healthy","healthy","watch","healthy","elevated","healthy","healthy","watch","healthy","healthy","watch","healthy"];

export default function NetworkIntelligence() {
  const [scope, setScope] = useState("all");
  const [selected, setSelected] = useState("mumbai");
  const [showLinks, setShowLinks] = useState(true);
  const [showLanding, setShowLanding] = useState(true);

  const visibleNodes = useMemo(() => NODES.filter((n) => {
    const isIndia = ["mumbai","chennai","kochi","tuticorin","thiruvananthapuram","delhi","bengaluru","hyderabad","kolkata","pune","bhopal","indore","ahmedabad","jaipur"].includes(n.id);
    if (scope === "india" && !isIndia) return false;
    if (scope === "global" && isIndia && !["mumbai","chennai"].includes(n.id)) return false;
    if (!showLanding && n.kind.includes("Cable landing")) return false;
    return true;
  }), [scope, showLanding]);

  const visibleIds = new Set(visibleNodes.map((n) => n.id));
  const visibleLinks = LINKS.filter(([a,b,,kind]) => visibleIds.has(a) && visibleIds.has(b) && (scope === "all" || (scope === "india" && kind === "domestic") || (scope === "global" && kind === "global")));
  const activeNode = NODES.find((n) => n.id === selected) || NODES[0];
  const isIndiaNode = ["mumbai","chennai","kochi","tuticorin","thiruvananthapuram","delhi","bengaluru","hyderabad","kolkata","pune","bhopal","indore","ahmedabad","jaipur"].includes(activeNode.id);
  const center = scope === "india" ? [21, 79] : scope === "global" ? [18, 0] : [19, 62];
  const zoom = scope === "india" ? 4.3 : scope === "global" ? 1.55 : 2.3;

  return (
    <section className="network-page">
      <div className="network-intro">
        <div><p className="eyebrow">DOMESTIC ↔ GLOBAL CONNECTIVITY</p><h2>India's digital network, connected to the world.</h2>
          <p>Explore Indian backbone hubs, internet exchanges, cable landing areas and illustrative international corridors.</p></div>
        <div className="network-demo-tag"><span className="status-dot" /> DEMO TELEMETRY · NOT LIVE</div>
      </div>

      <div className="network-metrics">
        <article><span>INDIAN LOCATIONS</span><strong>14</strong><small>Real city coordinates</small></article>
        <article><span>GLOBAL GATEWAYS</span><strong>15</strong><small>Across six world regions</small></article>
        <article><span>DOMESTIC CORRIDORS</span><strong>16</strong><small>Illustrative fibre paths</small></article>
        <article><span>INTERNATIONAL CORRIDORS</span><strong>15</strong><small>Illustrative global corridors</small></article>
      </div>

      <div className="network-layout">
        <div className="network-map-card">
          <div className="network-map-toolbar">
            <div className="network-tabs" role="group" aria-label="Map region">
              {[["all","Global view"],["india","India network"],["global","International"]].map(([value,label]) =>
                <button key={value} className={scope === value ? "selected" : ""} onClick={() => setScope(value)}>{label}</button>)}
            </div>
            <label className="network-toggle"><input type="checkbox" checked={showLinks} onChange={(e) => setShowLinks(e.target.checked)} /> Routes</label>
            <label className="network-toggle"><input type="checkbox" checked={showLanding} onChange={(e) => setShowLanding(e.target.checked)} /> Landing areas</label>
          </div>
          <MapContainer key={scope} center={center} zoom={zoom} minZoom={2} maxZoom={7} worldCopyJump className={`network-map ${scope === "global" ? "network-map-global" : ""}`}>
            <TileLayer
              attribution='&copy; OpenStreetMap &copy; CARTO'
              url={`https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=${import.meta.env.VITE_CARTO_API_KEY}`}
           />
            {showLinks && visibleLinks.map(([a,b,label,kind], i) => {
              const start = NODES.find((n) => n.id === a), end = NODES.find((n) => n.id === b);
              return <Polyline key={label} positions={[[start.lat,start.lon],[end.lat,end.lon]]}
                pathOptions={{ color: kind === "domestic" ? "#49b6e8" : "#ad8cf4", weight: 2.2, opacity: 0.78, dashArray: kind === "global" ? "7 7" : "3 6" }}>
                <Tooltip sticky>{label} · illustrative path</Tooltip>
              </Polyline>;
            })}
            {visibleNodes.map((node) => {
              const landing = node.kind.includes("Cable landing");
              const status = STATUS[DEMO_STATUS[NODES.indexOf(node) % DEMO_STATUS.length]] || STATUS.healthy;
              return <CircleMarker key={node.id} center={[node.lat,node.lon]} radius={selected === node.id ? 9 : landing ? 6.5 : 5.5}
                pathOptions={{ color: selected === node.id ? "#ffffff" : status.color, weight: selected === node.id ? 2.5 : 1.5,
                  fillColor: landing ? "#d8a85c" : isIndiaNode && node.id === "mumbai" ? "#52d1b2" : status.color, fillOpacity: 0.95 }}
                eventHandlers={{ click: () => setSelected(node.id) }}>
                <Tooltip direction="top" offset={[0,-6]}>{node.name} · {node.kind}</Tooltip>
              </CircleMarker>;
            })}
          </MapContainer>
          <div className="network-map-legend">
            <span><i className="legend-dot landing" /> Cable landing area</span><span><i className="legend-dot hub" /> Network / IXP hub</span>
            <span><i className="legend-line domestic" /> Domestic corridor</span><span><i className="legend-line global" /> Global corridor</span>
          </div>
          <p className="network-map-disclaimer">Route lines are conceptual visual corridors, not surveyed fibre or submarine cable tracks. Geographic points represent city-level locations, not facility coordinates.</p>
        </div>

        <aside className="network-side">
          <div className="network-detail">
            <div className="network-side-heading"><span>SELECTED LOCATION</span><span className="network-live-pill">MODEL DATA</span></div>
            <h3>{activeNode.name}</h3><p className="network-region">{activeNode.region} · {activeNode.kind}</p>
            <p className="network-note">{activeNode.note}</p>
            <div className="network-coordinate"><span>LAT / LON</span><strong>{activeNode.lat.toFixed(3)}°, {activeNode.lon.toFixed(3)}°</strong></div>
            <div className="network-coordinate"><span>REFERENCE</span><strong>{activeNode.basis}</strong></div>
            <span className="network-status" style={{color: STATUS[DEMO_STATUS[NODES.indexOf(activeNode)]].color}}>
              ● {STATUS[DEMO_STATUS[NODES.indexOf(activeNode)]].label} · simulated state
            </span>
          </div>
          <div className="network-cable-card">
            <div className="network-side-heading"><span>INDIA CABLE PROJECT SNAPSHOT</span><span>4 SYSTEMS</span></div>
            {CABLES.map((cable) => <div className="network-cable-row" key={cable.name}>
              <strong>{cable.name}</strong><span>{cable.landing}</span><small>{cable.status} · as reported {cable.date}</small>
            </div>)}
            <p className="network-source-note">Status snapshot from a Ministry of Electronics & IT parliamentary reply dated 18 March 2026; not a live project-status feed.</p>
          </div>
        </aside>
      </div>

      <div className="network-sources">
        <div><p className="eyebrow">DATA TRANSPARENCY</p><h3>What is real and what is modelled?</h3></div>
        <div className="network-source-grid">
          <article><b>Real geography</b><p>City coordinates and the existence of named cable landing cities / exchange locations are based on public references.</p></article>
          <article><b>Illustrative topology</b><p>Domestic fibre paths and international corridors show plausible connectivity concepts. They are not operator route maps.</p></article>
          <article><b>Simulated status</b><p>Health labels and operational states are demo values for interaction and resilience testing—not live network telemetry.</p></article>
        </div>
        <div className="network-source-links">
          <a href="https://www.pib.gov.in/PressReleasePage.aspx?PRID=2241783&lang=1&reg=3" target="_blank" rel="noreferrer">MeitY / PIB — data centres and cable systems (18 Mar 2026) ↗</a>
          <a href="https://www.cms.trai.gov.in/sites/default/files/2024-09/Recommendations_18112022.pdf" target="_blank" rel="noreferrer">TRAI — NIXI node context (2022) ↗</a>
          <a href="https://cms.trai.gov.in/sites/default/files/2024-09/Recommendations_18112022.pdf" target="_blank" rel="noreferrer">TRAI — submarine cable landing context ↗</a>
        </div>
      </div>
    </section>
  );
}

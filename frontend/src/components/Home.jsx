const FEATURES = [
  { n: "01", title: "Failure simulation", text: "Model cable cuts, hub outages, regional disasters and cyber incidents against the infrastructure graph.", tag: "SCENARIO ENGINE" },
  { n: "02", title: "Impact intelligence", text: "Trace affected regions, disconnected nodes, disrupted capacity and impacted user populations.", tag: "IMPACT ANALYSIS" },
  { n: "03", title: "Route resilience", text: "Inspect surviving paths, rerouted traffic, latency changes and links operating under pressure.", tag: "NETWORK PATHS" },
  { n: "04", title: "Threat assessment", text: "Understand a transparent 0–100 risk score with factor-level contributions and regional context.", tag: "RISK SCORING" },
  { n: "05", title: "Recovery playbooks", text: "Turn simulation outcomes into prioritised response actions and estimated restoration phases.", tag: "RESPONSE PLANNING" },
  { n: "06", title: "Resilience research", text: "Stress-test the graph, rank critical hubs and compare scenarios to uncover structural weak points.", tag: "MONTE CARLO LAB" },
];
const STEPS = ["Select a scenario", "Run the simulation", "Understand the impact", "Plan the response"];

export default function Home({ onLaunch, onIncidents, onNetwork }) {
  return (
    <div className="home-content">
      <section className="hero-panel">
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-copy">
          <div className="hero-kicker"><span className="kicker-line" /> DIGITAL INFRASTRUCTURE · RESILIENCE PLATFORM</div>
          <h2>See the failure.<br /><span>Understand the impact.</span></h2>
          <p className="hero-description">Explore how disruptions propagate across critical digital infrastructure. Simulate failures, measure resilience and build a clearer recovery strategy.</p>
          <div className="hero-actions">
            <button className="btn-primary" onClick={onLaunch}>Open simulator <span aria-hidden="true">↗</span></button>
            <button className="btn-secondary" onClick={onNetwork}>Explore network map <span aria-hidden="true">◎</span></button>
            <button className="btn-secondary" onClick={onIncidents}>Explore incident library <span aria-hidden="true">→</span></button>
          </div>
          <div className="hero-footnote"><span className="status-dot" /> Scenario-driven analysis <span className="footnote-separator">/</span> Explainable results</div>
        </div>
        <div className="hero-visual" aria-label="Illustration of connected infrastructure nodes">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="network-core"><span>DIA</span><small>NETWORK GRAPH</small></div>
          <i className="node node-a" /><i className="node node-b" /><i className="node node-c" /><i className="node node-d" /><i className="node node-e" />
          <span className="visual-label label-a">CORE / 01</span><span className="visual-label label-b">EDGE / 04</span>
        </div>
        <div className="hero-index">01 <span>/ 04</span></div>
      </section>

      <section className="section-block">
        <div className="section-heading"><div><p className="eyebrow">PLATFORM CAPABILITIES</p><h2>From disruption to informed decisions.</h2></div><p>One workspace to investigate failure scenarios and understand network resilience.</p></div>
        <div className="feature-grid">
          {FEATURES.map((f) => <article className="feature-card" key={f.n}>
            <div className="feature-top"><span>{f.n}</span><span className="feature-arrow">↗</span></div>
            <h3>{f.title}</h3><p>{f.text}</p><div className="feature-tag">{f.tag}</div>
          </article>)}
        </div>
      </section>

      <section className="workflow-panel">
        <div><p className="eyebrow">A CLEAR WORKFLOW</p><h2>Investigate in four steps.</h2><p className="workflow-copy">Move from a defined failure scenario to evidence-led recovery planning.</p></div>
        <ol className="workflow-steps">{STEPS.map((s, i) => <li key={s}><span>0{i + 1}</span><strong>{s}</strong></li>)}</ol>
      </section>
      <div className="data-note"><span>ⓘ</span><p><strong>Model transparency</strong> — Infrastructure capacities, links and user counts are illustrative model data. Historical incident summaries are researched separately; replay results are analogies on the model, not measurements of the real-world event.</p></div>
    </div>
  );
}

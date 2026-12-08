import { useEffect, useState } from "react";

const navigation = [
  ["▦", "Overview"],
  ["♙", "Customers"],
  ["▣", "Appointments"],
  ["✂", "Services & Packages"],
  ["◷", "Service History"],
  ["♛", "Loyalty & Rewards"],
  ["✉", "Campaigns"],
  ["▤", "Billing & Payments"],
  ["◇", "Inventory"],
  ["♧", "Staff"],
  ["▥", "Reports"]
];

const metrics = [
  ["Total customers", "—", "Connect database to load"],
  ["Today's bookings", "—", "Appointment module pending"],
  ["Monthly revenue", "—", "Billing module pending"],
  ["Loyalty members", "—", "Rewards module pending"]
];

export default function App() {
  const [apiStatus, setApiStatus] = useState("Checking API...");
  const [databaseStatus, setDatabaseStatus] = useState("Not checked");

  useEffect(() => {
    let active = true;

    fetch("/api/health")
      .then((response) => {
        if (!response.ok) throw new Error("API unavailable");
        return response.json();
      })
      .then((data) => {
        if (active) setApiStatus(data.service + " connected");
      })
      .catch(() => {
        if (active) setApiStatus("API not connected");
      });

    fetch("/api/health/database")
      .then((response) => response.json().then((data) => ({ ok: response.ok, data })))
      .then(({ ok, data }) => {
        if (active) {
          setDatabaseStatus(ok ? "Connected: " + data.database : "Connection failed");
        }
      })
      .catch(() => {
        if (active) setDatabaseStatus("Not reachable");
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">S</div>
          <div>
            <strong>Salon CRM</strong>
            <span>BUSINESS SUITE</span>
          </div>
        </div>

        <p className="workspace-label">WORKSPACE</p>
        <nav className="navigation" aria-label="Main navigation">
          {navigation.map(([icon, label], index) => (
            <button
              className={`nav-item ${index === 0 ? "active" : ""}`}
              key={label}
              type="button"
              disabled={index !== 0}
              title={index === 0 ? "Current page" : "This module will be implemented in a later phase"}
            >
              <span className="nav-icon" aria-hidden="true">{icon}</span>
              <span>{label}</span>
              {index !== 0 && <small className="coming-soon">Soon</small>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <strong>Need help?</strong>
            <span>Support and help centre will be added in a later phase.</span>
          </div>
          <div className="user-mini">
            <div className="avatar">A</div>
            <div><strong>Workspace Admin</strong><span>Owner account</span></div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">SALON MANAGEMENT</p>
            <h1>Business overview</h1>
            <p className="muted">Manage customers, bookings and salon operations from one place.</p>
          </div>
          <span className="date-chip">{new Date().toLocaleDateString("en-IN", {
            day: "2-digit", month: "short", year: "numeric"
          })}</span>
        </header>

        <section className="welcome-banner">
          <span className="banner-label">YOUR SALON WORKSPACE</span>
          <h2>Welcome to your business dashboard</h2>
          <p>Start by setting up the business profile, services, team and customers.</p>
          <span className="banner-decoration" aria-hidden="true">✦</span>
        </section>

        <section className="section-heading">
          <div>
            <h2>Business snapshot</h2>
            <p className="muted">Live figures will appear after business modules are connected.</p>
          </div>
          <span className="period-chip">This month</span>
        </section>

        <section className="metrics-grid" aria-label="Business metrics">
          {metrics.map(([label, value, note]) => (
            <article className="metric-card" key={label}>
              <span className="metric-label">{label}</span>
              <strong className="metric-value">{value}</strong>
              <small className="metric-note">{note}</small>
            </article>
          ))}
        </section>

        <section className="content-grid">
          <article className="panel">
            <div className="panel-heading">
              <div><h3>Recent activity</h3><p className="muted">Latest salon operations</p></div>
              <span className="small-tag">Coming next</span>
            </div>
            <div className="empty-state">
              <div className="empty-icon">◷</div>
              <strong>No activity yet</strong>
              <p>Bookings, customer visits and payments will appear here after those modules are enabled.</p>
            </div>
          </article>

          <article className="panel">
            <div className="panel-heading">
              <div><h3>Platform status</h3><p className="muted">Local development checks</p></div>
              <span className="status-dot" />
            </div>
            <div className="status-row"><span>Frontend</span><strong className="status-ok">Running</strong></div>
            <div className="status-row"><span>Backend API</span><strong>{apiStatus}</strong></div>
            <div className="status-row"><span>Database</span><strong>{databaseStatus}</strong></div>
            <div className="status-row"><span>Authentication</span><strong className="status-pending">Not configured</strong></div>
          </article>
        </section>

        <footer className="footer">Salon CRM Platform <span>•</span> Development workspace</footer>
      </main>
    </div>
  );
}

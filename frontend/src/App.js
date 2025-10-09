import React, { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errorHistory, setErrorHistory] = useState([]);
  const [selectedError, setSelectedError] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchErrorHistory();
  }, []);

  const fetchErrorHistory = async () => {
    try {
      const res = await axios.get("http://localhost:5000/errors");
      setErrorHistory(res.data.errors || []);
    } catch (err) {
      console.error(err);
      setErrorHistory([]);
    }
  };

  const generateError = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.post("http://localhost:5000/send-error");
      if (res.data && res.data.success) {
        await fetchErrorHistory();
        setSelectedError(res.data.error || null);
        setShowModal(Boolean(res.data.error));
      }
    } catch (err) {
      setError(err.message || "Request failed");
    } finally {
      setLoading(false);
    }
  };

  const openErrorModal = (item) => {
    setSelectedError(item);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedError(null);
  };

  const counts = errorHistory.reduce(
    (acc, cur) => {
      acc.total += 1;
      if (cur.severity === "high") acc.high += 1;
      if (cur.severity === "medium") acc.medium += 1;
      if (cur.severity === "low") acc.low += 1;
      return acc;
    },
    { total: 0, high: 0, medium: 0, low: 0 }
  );

  const formatTime = (ts) => (ts ? new Date(ts).toLocaleString() : "-");

  return (
    <div className="App">
      <header className="header">
        <div className="header-left">
          <div className="logo">EA</div>
          <div>
            <h1 className="title">Error Dashboard</h1>
            <p className="subtitle">
              Error analysis & monitoring — generate and inspect errors
            </p>
            <div className="project-info">
              <span className="badge">Project: cpsProject</span>
              <span className="badge" style={{ marginLeft: 8 }}>
                Deployed: Production
              </span>
            </div>
          </div>
        </div>

        <div className="header-right">
          <div className="controls">
            <button className="btn" onClick={fetchErrorHistory} title="Refresh">
              Refresh
            </button>
            <button
              className={"btn primary"}
              onClick={generateError}
              disabled={loading}
            >
              {loading ? "Generating..." : "Generate Error"}
            </button>
          </div>

          <div className="user">
            <div className="avatar">R</div>
            <div style={{ marginLeft: 10 }}>
              <div style={{ fontWeight: 700 }}>rohitRanjan</div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>Owner</div>
            </div>
          </div>
        </div>
      </header>

      {error && <div className="empty">Request error: {error}</div>}

      <div className="grid">
        <div className="card">
          <h3>Total Errors</h3>
          <div className="value">{counts.total}</div>
        </div>
        <div className="card">
          <h3>High Severity</h3>
          <div className="value">{counts.high}</div>
        </div>
        <div className="card">
          <h3>Medium / Low</h3>
          <div className="value">
            {counts.medium} / {counts.low}
          </div>
        </div>
      </div>

      <div className="main">
        <div className="panel">
          <h4>Recent activity</h4>

          <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
            <div style={{ flex: 1 }} className="card">
              <div
                style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}
              >
                Errors today
              </div>
              <div style={{ marginTop: 8, fontSize: 20, fontWeight: 800 }}>
                {
                  errorHistory.filter((e) => {
                    try {
                      const d = new Date(e.timestamp);
                      const now = new Date();
                      return d.toDateString() === now.toDateString();
                    } catch (err) {
                      return false;
                    }
                  }).length
                }
              </div>
              <div className="hint">vs last 24h</div>
            </div>

            <div style={{ flex: 1 }} className="card">
              <div
                style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}
              >
                Active types
              </div>
              <div style={{ marginTop: 8, fontSize: 20, fontWeight: 800 }}>
                {Array.from(new Set(errorHistory.map((e) => e.type))).length}
              </div>
              <div className="hint">unique error categories</div>
            </div>

            <div style={{ flex: 1 }} className="card">
              <div
                style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}
              >
                High severity
              </div>
              <div style={{ marginTop: 8, fontSize: 20, fontWeight: 800 }}>
                {counts.high}
              </div>
              <div className="hint">critical incidents</div>
            </div>
          </div>

          <div className="chart-placeholder">[Activity chart placeholder]</div>
        </div>

        <div className="panel">
          <h4>Recent errors</h4>

          {errorHistory.length === 0 ? (
            <div className="empty">No errors yet</div>
          ) : (
            <div className="table-container">
              <table
                className="error-table"
                style={{ width: "100%", borderCollapse: "collapse" }}
              >
                <thead>
                  <tr style={{ textAlign: "left" }}>
                    <th>Type</th>
                    <th>Message</th>
                    <th>When</th>
                    <th>Stack</th>
                    <th style={{ textAlign: "center" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {errorHistory.slice(0, 8).map((it) => (
                    <tr key={it.id || it.timestamp}>
                      <td className="error-type-cell">
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <span
                            className="severity-badge-table"
                            style={{
                              background:
                                it.severity === "high"
                                  ? "linear-gradient(135deg,#ef4444,#f87171)"
                                  : it.severity === "medium"
                                  ? "linear-gradient(135deg,#f59e0b,#fbbf24)"
                                  : "linear-gradient(135deg,#10b981,#34d399)",
                            }}
                          >
                            {it.severity}
                          </span>
                          <div>{it.type}</div>
                        </div>
                      </td>

                      <td className="error-message-cell">
                        <div className="message-preview" title={it.message}>
                          {it.message}
                        </div>
                      </td>

                      <td className="timestamp-cell">
                        <div className="timestamp-wrapper">
                          <div className="date">
                            {new Date(it.timestamp).toLocaleDateString()}
                          </div>
                          <div className="time">
                            {new Date(it.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      </td>

                      <td className="stack-cell">
                        <div className="stack-preview" title={it.stack || ""}>
                          {(it.stack || "-").slice(0, 140)}
                        </div>
                      </td>

                      <td className="actions-cell">
                        <button
                          className="view-details-btn"
                          onClick={() => openErrorModal(it)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showModal && selectedError && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <strong>{selectedError.type}</strong>
                <div className="meta">
                  {selectedError.severity} •{" "}
                  {formatTime(selectedError.timestamp)}
                </div>
              </div>
              <div>
                <button className="btn" onClick={closeModal}>
                  Close
                </button>
              </div>
            </div>

            <div style={{ marginTop: 12 }}>
              <h4 style={{ margin: "6px 0" }}>Error</h4>
              <div className="meta">{selectedError.message}</div>

              <h4 style={{ margin: "10px 0 6px" }}>Stack</h4>
              <pre>{selectedError.stack || "-"}</pre>

              <h4 style={{ margin: "10px 0 6px" }}>AI Analysis</h4>
              <div className="meta">
                {selectedError.aiAnalysis ? (
                  selectedError.aiAnalysis
                    .split("\n")
                    .map((l, i) => <div key={i}>{l}</div>)
                ) : (
                  <div className="meta">No analysis available</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="footer">
        <div>© {new Date().getFullYear()} cpsProject</div>
        <div>
          <span style={{ marginRight: 12 }}>Project: cpsProject</span>
          <span style={{ marginRight: 12 }}>
            Deployed on: production.example.com
          </span>
          <span>Version: 1.0.0</span>
        </div>
        <div>
          Signed in as <strong>rohitRanjan</strong>
        </div>
      </footer>
    </div>
  );
}

export default App;

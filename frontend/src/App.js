import React, { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errorHistory, setErrorHistory] = useState([]);
  const [selectedError, setSelectedError] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Fetch error history on component mount
  useEffect(() => {
    fetchErrorHistory();
  }, []);

  const fetchErrorHistory = async () => {
    try {
      const response = await axios.get("http://localhost:5000/errors");
      setErrorHistory(response.data.errors);
    } catch (err) {
      console.error("Failed to fetch error history:", err);
    }
  };

  const generateError = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios.post("http://localhost:5000/send-error");
      if (response.data.success) {
        // Refresh error history
        await fetchErrorHistory();
        // Show the new error in modal
        setSelectedError(response.data.error);
        setShowModal(true);
      }
    } catch (err) {
      setError("Failed to generate error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const openErrorModal = (errorItem) => {
    setSelectedError(errorItem);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedError(null);
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "high":
        return "#dc3545";
      case "medium":
        return "#fd7e14";
      case "low":
        return "#28a745";
      default:
        return "#6c757d";
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>🔍 Error Dashboard</h1>
        <p>Generate errors and analyze them with AI</p>
        <button
          onClick={generateError}
          disabled={loading}
          className="generate-button"
        >
          {loading ? "Generating..." : "⚡ Generate New Error"}
        </button>
      </header>

      {error && (
        <div className="error-message">
          <h3>❌ Request Error</h3>
          <p>{error}</p>
        </div>
      )}

      <main className="dashboard">
        <div className="dashboard-header">
          <h2>📊 Error History ({errorHistory.length})</h2>
        </div>

        {errorHistory.length === 0 ? (
          <div className="empty-state">
            <p>No errors yet.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="error-table">
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Type</th>
                  <th>Error Message</th>
                  <th>Timestamp</th>
                  <th>Stack Trace</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {errorHistory.map((errorItem) => (
                  <tr key={errorItem.id} className="error-row">
                    <td>
                      <span
                        className="severity-badge-table"
                        style={{
                          backgroundColor: getSeverityColor(errorItem.severity),
                        }}
                      >
                        {errorItem.severity}
                      </span>
                    </td>
                    <td className="error-type-cell">{errorItem.type}</td>
                    <td className="error-message-cell">
                      <div
                        className="message-preview"
                        title={errorItem.message}
                      >
                        {errorItem.message.length > 60
                          ? `${errorItem.message.substring(0, 60)}...`
                          : errorItem.message}
                      </div>
                    </td>
                    <td className="timestamp-cell">
                      <div className="timestamp-wrapper">
                        <span className="date">
                          {new Date(errorItem.timestamp).toLocaleDateString()}
                        </span>
                        <span className="time">
                          {new Date(errorItem.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </td>
                    <td className="stack-cell">
                      <div className="stack-preview" title={errorItem.stack}>
                        {errorItem.stack.split("\n")[0].substring(0, 40)}...
                      </div>
                    </td>
                    <td className="actions-cell">
                      <button
                        className="view-details-btn"
                        onClick={() => openErrorModal(errorItem)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Modal */}
      {showModal && selectedError && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🐛 Error Analysis</h3>
              <button className="close-button" onClick={closeModal}>
                ×
              </button>
            </div>

            <div className="modal-body">
              <div className="error-info">
                <div className="error-meta">
                  <span
                    className="severity-badge"
                    style={{
                      backgroundColor: getSeverityColor(selectedError.severity),
                    }}
                  >
                    {selectedError.severity}
                  </span>
                  <span className="error-type-badge">{selectedError.type}</span>
                  <span className="timestamp">
                    {formatTime(selectedError.timestamp)}
                  </span>
                </div>

                <div className="error-message-full">
                  <strong>Error:</strong> {selectedError.message}
                </div>
              </div>

              <div className="stack-section">
                <h4>📋 Stack Trace</h4>
                <pre className="stack-trace">{selectedError.stack}</pre>
              </div>

              <div className="ai-analysis">
                <h4>🤖 AI Solution</h4>
                <div className="ai-content">
                  {selectedError.aiAnalysis.split("\n").map((line, index) => {
                    if (line.startsWith("**") && line.endsWith("**")) {
                      return (
                        <h5 key={index} className="ai-heading">
                          {line.replace(/\*\*/g, "")}
                        </h5>
                      );
                    }
                    return line.trim() ? <p key={index}>{line}</p> : null;
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

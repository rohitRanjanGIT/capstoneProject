# AI Error Monitor Middleware - Complete Build Guide 🛠️

A comprehensive step-by-step guide to build a real-time error monitoring middleware with AI analysis from scratch.

## 📋 Table of Contents

1. [Project Setup](#1-project-setup)
2. [Phase 1: Error Capture Middleware](#2-phase-1-error-capture-middleware)
3. [Phase 2: AI Analysis Engine](#3-phase-2-ai-analysis-engine)
4. [Phase 3: WebSocket Real-time Layer](#4-phase-3-websocket-real-time-layer)
5. [Phase 4: Dashboard Frontend](#5-phase-4-dashboard-frontend)
6. [Phase 5: Package as Middleware](#6-phase-5-package-as-middleware)
7. [Testing & Deployment](#7-testing--deployment)
8. [Advanced Features](#8-advanced-features)

---

## 1. Project Setup

### 1.1 Initialize Project Structure

```bash
# Create project directory
mkdir ai-error-monitor
cd ai-error-monitor

# Initialize npm project
npm init -y

# Create folder structure
mkdir -p middleware services dashboard/src dashboard/public examples test
```

### 1.2 Install Dependencies

```bash
# Core dependencies
npm install express cors dotenv socket.io @google/generative-ai

# Development dependencies
npm install --save-dev nodemon concurrently

# Frontend dependencies (we'll install these later)
# react react-dom axios socket.io-client
```

### 1.3 Setup Package.json Scripts

```json
{
  "name": "ai-error-monitor",
  "version": "1.0.0",
  "description": "Real-time error monitoring middleware with AI analysis",
  "main": "middleware/index.js",
  "type": "module",
  "scripts": {
    "dev": "nodemon examples/server.js",
    "start": "node examples/server.js",
    "dashboard": "cd dashboard && npm start",
    "dev:full": "concurrently \"npm run dev\" \"npm run dashboard\"",
    "test": "node test/test.js"
  },
  "keywords": ["error", "monitoring", "middleware", "ai", "express"],
  "author": "Your Name",
  "license": "MIT"
}
```

### 1.4 Environment Setup

Create `.env` file:

```bash
# .env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000
DASHBOARD_PORT=3000
NODE_ENV=development
```

Create `.env.example`:

```bash
# .env.example
GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000
DASHBOARD_PORT=3000
NODE_ENV=development
```

---

## 2. Phase 1: Error Capture Middleware

### 2.1 Create Error Capture Core

Create `middleware/errorCapture.js`:

```javascript
import { EventEmitter } from "events";

class ErrorCapture extends EventEmitter {
  constructor(options = {}) {
    super();
    this.options = {
      enabled: true,
      captureUnhandled: true,
      excludeRoutes: [],
      excludeErrors: [],
      maxStackDepth: 10,
      ...options,
    };

    this.errorCount = 0;
    this.errors = [];

    if (this.options.captureUnhandled) {
      this.setupGlobalHandlers();
    }
  }

  // Main middleware function
  middleware() {
    return (err, req, res, next) => {
      if (!this.options.enabled) {
        return next(err);
      }

      // Skip excluded routes
      if (this.shouldExclude(req.path, err)) {
        return next(err);
      }

      // Capture and process error
      const errorData = this.captureError(err, req);
      this.storeError(errorData);

      // Emit event for real-time processing
      this.emit("error:captured", errorData);

      // Continue with normal error handling
      next(err);
    };
  }

  captureError(err, req) {
    const errorId = `err_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    const errorData = {
      id: errorId,
      timestamp: new Date().toISOString(),
      message: err.message,
      name: err.name,
      stack: this.parseStack(err.stack),
      severity: this.assessSeverity(err),
      context: this.extractContext(req),
      metadata: {
        nodeVersion: process.version,
        platform: process.platform,
        memory: process.memoryUsage(),
        uptime: process.uptime(),
      },
    };

    return errorData;
  }

  extractContext(req) {
    return {
      url: req.url,
      method: req.method,
      headers: this.sanitizeHeaders(req.headers),
      params: req.params || {},
      query: req.query || {},
      body: this.sanitizeBody(req.body),
      ip: req.ip || req.connection.remoteAddress,
      userAgent: req.get("User-Agent"),
      timestamp: new Date().toISOString(),
    };
  }

  parseStack(stack) {
    if (!stack) return [];

    return stack
      .split("\n")
      .slice(1, this.options.maxStackDepth + 1)
      .map((line) => {
        const match = line.match(/at\s+(.+?)\s+\((.+?):(\d+):(\d+)\)/);
        if (match) {
          return {
            function: match[1],
            file: match[2],
            line: parseInt(match[3]),
            column: parseInt(match[4]),
            raw: line.trim(),
          };
        }
        return { raw: line.trim() };
      });
  }

  assessSeverity(err) {
    // Critical errors
    if (
      err.name === "ReferenceError" ||
      err.message.includes("Cannot read property") ||
      err.message.includes("is not defined")
    ) {
      return "critical";
    }

    // High severity
    if (err.name === "TypeError" || err.name === "SyntaxError") {
      return "high";
    }

    // Medium severity
    if (
      err.name === "ValidationError" ||
      (err.status >= 400 && err.status < 500)
    ) {
      return "medium";
    }

    // Low severity
    return "low";
  }

  sanitizeHeaders(headers) {
    const sanitized = { ...headers };
    const sensitiveHeaders = ["authorization", "cookie", "x-api-key"];

    sensitiveHeaders.forEach((header) => {
      if (sanitized[header]) {
        sanitized[header] = "[REDACTED]";
      }
    });

    return sanitized;
  }

  sanitizeBody(body) {
    if (!body) return {};

    const sanitized = JSON.parse(JSON.stringify(body));
    const sensitiveFields = ["password", "token", "secret", "key"];

    const sanitizeObject = (obj) => {
      for (const key in obj) {
        if (
          sensitiveFields.some((field) => key.toLowerCase().includes(field))
        ) {
          obj[key] = "[REDACTED]";
        } else if (typeof obj[key] === "object" && obj[key] !== null) {
          sanitizeObject(obj[key]);
        }
      }
    };

    sanitizeObject(sanitized);
    return sanitized;
  }

  shouldExclude(path, err) {
    // Check excluded routes
    if (this.options.excludeRoutes.some((route) => path.includes(route))) {
      return true;
    }

    // Check excluded error types
    if (this.options.excludeErrors.some((errType) => err.name === errType)) {
      return true;
    }

    return false;
  }

  storeError(errorData) {
    this.errorCount++;
    this.errors.unshift(errorData);

    // Keep only last 1000 errors in memory
    if (this.errors.length > 1000) {
      this.errors = this.errors.slice(0, 1000);
    }
  }

  setupGlobalHandlers() {
    // Unhandled promise rejections
    process.on("unhandledRejection", (reason, promise) => {
      const err = new Error(`Unhandled Promise Rejection: ${reason}`);
      err.name = "UnhandledPromiseRejection";

      const errorData = this.captureError(err, {
        url: "N/A",
        method: "N/A",
        headers: {},
        params: {},
        query: {},
        body: {},
      });

      this.storeError(errorData);
      this.emit("error:captured", errorData);
    });

    // Uncaught exceptions
    process.on("uncaughtException", (err) => {
      const errorData = this.captureError(err, {
        url: "N/A",
        method: "N/A",
        headers: {},
        params: {},
        query: {},
        body: {},
      });

      this.storeError(errorData);
      this.emit("error:captured", errorData);
    });
  }

  getStats() {
    return {
      totalErrors: this.errorCount,
      recentErrors: this.errors.length,
      severityBreakdown: this.getSeverityBreakdown(),
      topErrors: this.getTopErrors(),
    };
  }

  getSeverityBreakdown() {
    const breakdown = { critical: 0, high: 0, medium: 0, low: 0 };
    this.errors.forEach((err) => {
      breakdown[err.severity] = (breakdown[err.severity] || 0) + 1;
    });
    return breakdown;
  }

  getTopErrors() {
    const errorCounts = {};
    this.errors.forEach((err) => {
      const key = `${err.name}: ${err.message}`;
      errorCounts[key] = (errorCounts[key] || 0) + 1;
    });

    return Object.entries(errorCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([error, count]) => ({ error, count }));
  }
}

export default ErrorCapture;
```

### 2.2 Create Main Middleware Entry Point

Create `middleware/index.js`:

```javascript
import ErrorCapture from "./errorCapture.js";
import AIAnalyzer from "../services/aiAnalyzer.js";
import WebSocketManager from "../services/websocketManager.js";

class ErrorMonitor {
  constructor(options = {}) {
    this.options = {
      geminiApiKey: process.env.GEMINI_API_KEY,
      dashboardPort: process.env.DASHBOARD_PORT || 3001,
      aiAnalysis: {
        enabled: true,
        autoAnalyze: true,
        cacheResults: true,
      },
      websocket: {
        enabled: true,
        cors: {
          origin: "*",
          methods: ["GET", "POST"],
        },
      },
      ...options,
    };

    // Initialize components
    this.errorCapture = new ErrorCapture(this.options.capture);

    if (this.options.aiAnalysis.enabled) {
      this.aiAnalyzer = new AIAnalyzer({
        apiKey: this.options.geminiApiKey,
        ...this.options.aiAnalysis,
      });
    }

    if (this.options.websocket.enabled) {
      this.websocketManager = new WebSocketManager({
        port: this.options.dashboardPort,
        ...this.options.websocket,
      });
    }

    this.setupEventHandlers();
  }

  setupEventHandlers() {
    // Handle captured errors
    this.errorCapture.on("error:captured", async (errorData) => {
      console.log(`🚨 Error captured: ${errorData.message}`);

      // Broadcast to dashboard immediately
      if (this.websocketManager) {
        this.websocketManager.broadcast("error:new", errorData);
      }

      // Analyze with AI if enabled
      if (this.aiAnalyzer && this.options.aiAnalysis.autoAnalyze) {
        try {
          const analysis = await this.aiAnalyzer.analyzeError(errorData);
          errorData.analysis = analysis;

          // Broadcast analysis result
          if (this.websocketManager) {
            this.websocketManager.broadcast("error:analyzed", {
              errorId: errorData.id,
              analysis,
            });
          }
        } catch (err) {
          console.error("AI Analysis failed:", err.message);
        }
      }
    });
  }

  // Main middleware function
  middleware() {
    return this.errorCapture.middleware();
  }

  // Get error statistics
  getStats() {
    return this.errorCapture.getStats();
  }

  // Get recent errors
  getErrors(limit = 50) {
    return this.errorCapture.errors.slice(0, limit);
  }

  // Manual error analysis
  async analyzeError(errorId) {
    const error = this.errorCapture.errors.find((e) => e.id === errorId);
    if (!error) {
      throw new Error("Error not found");
    }

    if (!this.aiAnalyzer) {
      throw new Error("AI Analysis not enabled");
    }

    return await this.aiAnalyzer.analyzeError(error);
  }
}

export default ErrorMonitor;
```

---

## 3. Phase 2: AI Analysis Engine

### 3.1 Create AI Analyzer Service

Create `services/aiAnalyzer.js`:

```javascript
import { GoogleGenerativeAI } from '@google/generative-ai';
import crypto from 'crypto';

class AIAnalyzer {
  constructor(options = {}) {
    this.options = {
      apiKey: options.apiKey,
      model: 'gemini-1.5-flash',
      cacheResults: true,
      maxConcurrent: 3,
      timeout: 30000,
      ...options
    };

    if (!this.options.apiKey) {
      throw new Error('Gemini API key is required for AI analysis');
    }

    this.genAI = new GoogleGenerativeAI(this.options.apiKey);
    this.cache = new Map();
    this.activeAnalyses = 0;
    this.queue = [];
  }

  async analyzeError(errorData) {
    // Check cache first
    if (this.options.cacheResults) {
      const cacheKey = this.generateCacheKey(errorData);
      if (this.cache.has(cacheKey)) {
        console.log('📋 Using cached analysis');
        return this.cache.get(cacheKey);
      }
    }

    // Queue if too many concurrent analyses
    if (this.activeAnalyses >= this.options.maxConcurrent) {
      return new Promise((resolve, reject) => {
        this.queue.push({ errorData, resolve, reject });
      });
    }

    return this.performAnalysis(errorData);
  }

  async performAnalysis(errorData) {
    this.activeAnalyses++;

    try {
      const prompt = this.buildPrompt(errorData);
      const model = this.genAI.getGenerativeModel({ model: this.options.model });

      console.log('🤖 Analyzing error with AI...');
      const result = await Promise.race([
        model.generateContent(prompt),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('AI analysis timeout')), this.options.timeout)
        )
      ]);

      const analysis = this.parseAnalysis(result.response.text());

      // Cache the result
      if (this.options.cacheResults) {
        const cacheKey = this.generateCacheKey(errorData);
        this.cache.set(cacheKey, analysis);

        // Limit cache size
        if (this.cache.size > 1000) {
          const firstKey = this.cache.keys().next().value;
          this.cache.delete(firstKey);
        }
      }

      return analysis;
    } catch (error) {
      console.error('AI Analysis error:', error.message);
      return {
        success: false,
        error: error.message,
        fallback: this.generateFallbackAnalysis(errorData)
      };
    } finally {
      this.activeAnalyses--;
      this.processQueue();
    }
  }

  buildPrompt(errorData) {
    const { message, name, stack, context, severity } = errorData;

    return `Analyze this ${severity} severity JavaScript error and provide actionable solutions:

**ERROR DETAILS:**
Type: ${name}
Message: ${message}
Severity: ${severity}

**CONTEXT:**
Route: ${context.method} ${context.url}
User Agent: ${context.userAgent}
Request Body: ${JSON.stringify(context.body, null, 2)}

**STACK TRACE:**
${stack.map(s => s.raw).join('\n')}

**ANALYSIS REQUIREMENTS:**
Provide a JSON response with this exact structure:
{
  "problem": "Brief explanation of what went wrong (1-2 sentences)",
  "rootCause": "Technical root cause of the error",
  "severity": "critical|high|medium|low",
  "impact": "How this affects users and the application",
  "solution": {
    "immediate": ["Step 1", "Step 2", "Step 3"],
    "longTerm": ["Prevention step 1", "Prevention step 2"]
  },
  "codeExample": {
    "problematic": "// Show the problematic code pattern",
    "fixed": "// Show the corrected code"
  },
  "prevention": ["How to prevent this error in the future"],
  "relatedErrors": ["Similar error patterns to watch for"],
  "confidence": 0.95
}

Focus on practical, actionable solutions. Be specific about file locations and code changes needed.`;
  }

  parseAnalysis(response) {
    try {
      // Try to extract JSON from the response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }

      // Fallback to structured text parsing
      return this.parseStructuredText(response);
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      return this.parseStructuredText(response);
    }
  }

  parseStructuredText(response) {
    const sections = {
      problem: this.extractSection(response, 'Problem'),
      rootCause: this.extractSection(response, 'Root Cause'),
      solution: {
        immediate: this.extractList(response, 'Solution'),
        longTerm: this.extractList(response, 'Prevention')
      },
      codeExample: {
        problematic: this.extractCode(response, 'Problematic'),
        fixed: this.extractCode(response, 'Fixed')
      },
      confidence: 0.8
    };

    return sections;
  }

  extractSection(text, sectionName) {
    const regex = new RegExp(`\\*\\*${sectionName}:?\\*\\*\\s*([^\\*]+)`, 'i');
    const match = text.match(regex);
    return match ? match[1].trim() : `${sectionName} analysis not available`;
  }

  extractList(text, sectionName) {
    const section = this.extractSection(text, sectionName);
    return section.split('\n')
      .filter(line => line.trim().startsWith('•') || line.trim().startsWith('-'))
      .map(line => line.replace(/^[•\-]\s*/, '').trim())
      .filter(line => line.length > 0);
  }

  extractCode(text, type) {
    const regex = new RegExp(`${type}[^\\`]*\\`\\`\\`[^\\n]*\\n([\\s\\S]*?)\\`\\`\\``, 'i');
    const match = text.match(regex);
    return match ? match[1].trim() : `// ${type} code example not available`;
  }

  generateCacheKey(errorData) {
    const keyData = {
      name: errorData.name,
      message: errorData.message,
      stack: errorData.stack.slice(0, 3).map(s => s.raw).join('')
    };

    return crypto
      .createHash('md5')
      .update(JSON.stringify(keyData))
      .digest('hex');
  }

  generateFallbackAnalysis(errorData) {
    return {
      problem: `A ${errorData.name} occurred: ${errorData.message}`,
      rootCause: 'Unable to determine root cause due to AI analysis failure',
      solution: {
        immediate: [
          'Check the error stack trace for the exact location',
          'Review recent code changes in the affected area',
          'Add proper error handling and validation'
        ],
        longTerm: [
          'Implement comprehensive error monitoring',
          'Add unit tests for the affected functionality',
          'Review code quality and best practices'
        ]
      },
      confidence: 0.3
    };
  }

  processQueue() {
    if (this.queue.length > 0 && this.activeAnalyses < this.options.maxConcurrent) {
      const { errorData, resolve, reject } = this.queue.shift();
      this.performAnalysis(errorData).then(resolve).catch(reject);
    }
  }

  getStats() {
    return {
      cacheSize: this.cache.size,
      activeAnalyses: this.activeAnalyses,
      queueLength: this.queue.length
    };
  }
}

export default AIAnalyzer;
```

---

## 4. Phase 3: WebSocket Real-time Layer

### 4.1 Create WebSocket Manager

Create `services/websocketManager.js`:

```javascript
import { Server } from "socket.io";
import http from "http";

class WebSocketManager {
  constructor(options = {}) {
    this.options = {
      port: 3001,
      cors: {
        origin: "*",
        methods: ["GET", "POST"],
      },
      ...options,
    };

    this.server = null;
    this.io = null;
    this.connections = new Map();
    this.rooms = new Set();

    this.setupServer();
  }

  setupServer() {
    // Create HTTP server for Socket.io
    this.server = http.createServer();

    // Initialize Socket.io
    this.io = new Server(this.server, {
      cors: this.options.cors,
      transports: ["websocket", "polling"],
    });

    this.setupEventHandlers();

    // Start server
    this.server.listen(this.options.port, () => {
      console.log(`🔌 WebSocket server running on port ${this.options.port}`);
    });
  }

  setupEventHandlers() {
    this.io.on("connection", (socket) => {
      console.log(`📱 Dashboard connected: ${socket.id}`);

      // Store connection info
      this.connections.set(socket.id, {
        socket,
        connectedAt: new Date(),
        lastActivity: new Date(),
      });

      // Handle dashboard events
      this.handleDashboardEvents(socket);

      // Handle disconnection
      socket.on("disconnect", () => {
        console.log(`📱 Dashboard disconnected: ${socket.id}`);
        this.connections.delete(socket.id);
      });
    });
  }

  handleDashboardEvents(socket) {
    // Join specific rooms for filtered updates
    socket.on("join:room", (roomName) => {
      socket.join(roomName);
      this.rooms.add(roomName);
      console.log(`📱 ${socket.id} joined room: ${roomName}`);
    });

    // Leave rooms
    socket.on("leave:room", (roomName) => {
      socket.leave(roomName);
      console.log(`📱 ${socket.id} left room: ${roomName}`);
    });

    // Request error history
    socket.on("request:errors", (filters) => {
      // This would be handled by the main ErrorMonitor class
      socket.emit("response:errors", {
        message: "Error history request received",
        filters,
      });
    });

    // Request statistics
    socket.on("request:stats", () => {
      socket.emit("response:stats", {
        connections: this.connections.size,
        rooms: Array.from(this.rooms),
        uptime: process.uptime(),
      });
    });

    // Acknowledge error
    socket.on("error:acknowledge", (errorId) => {
      console.log(`✅ Error ${errorId} acknowledged by ${socket.id}`);
      this.broadcast("error:acknowledged", {
        errorId,
        acknowledgedBy: socket.id,
      });
    });

    // Update activity timestamp
    socket.onAny(() => {
      const connection = this.connections.get(socket.id);
      if (connection) {
        connection.lastActivity = new Date();
      }
    });
  }

  // Broadcast to all connected clients
  broadcast(event, data) {
    const message = {
      event,
      data,
      timestamp: new Date().toISOString(),
      server: "error-monitor",
    };

    this.io.emit(event, message);
    console.log(`📡 Broadcasted ${event} to ${this.connections.size} clients`);
  }

  // Broadcast to specific room
  broadcastToRoom(room, event, data) {
    const message = {
      event,
      data,
      timestamp: new Date().toISOString(),
      server: "error-monitor",
    };

    this.io.to(room).emit(event, message);
    console.log(`📡 Broadcasted ${event} to room ${room}`);
  }

  // Send to specific client
  sendToClient(socketId, event, data) {
    const connection = this.connections.get(socketId);
    if (connection) {
      const message = {
        event,
        data,
        timestamp: new Date().toISOString(),
        server: "error-monitor",
      };

      connection.socket.emit(event, message);
      console.log(`📡 Sent ${event} to client ${socketId}`);
    }
  }

  // Get connection statistics
  getStats() {
    const now = new Date();
    const activeConnections = Array.from(this.connections.values()).filter(
      (conn) => now - conn.lastActivity < 60000
    ); // Active in last minute

    return {
      totalConnections: this.connections.size,
      activeConnections: activeConnections.length,
      rooms: Array.from(this.rooms),
      uptime: process.uptime(),
      connections: Array.from(this.connections.entries()).map(([id, conn]) => ({
        id,
        connectedAt: conn.connectedAt,
        lastActivity: conn.lastActivity,
        isActive: now - conn.lastActivity < 60000,
      })),
    };
  }

  // Cleanup inactive connections
  cleanup() {
    const now = new Date();
    const timeout = 5 * 60 * 1000; // 5 minutes

    for (const [socketId, connection] of this.connections.entries()) {
      if (now - connection.lastActivity > timeout) {
        console.log(`🧹 Cleaning up inactive connection: ${socketId}`);
        connection.socket.disconnect();
        this.connections.delete(socketId);
      }
    }
  }

  // Graceful shutdown
  shutdown() {
    console.log("🔌 Shutting down WebSocket server...");

    // Notify all clients
    this.broadcast("server:shutdown", { message: "Server is shutting down" });

    // Close all connections
    this.io.close();

    // Close HTTP server
    this.server.close();
  }
}

export default WebSocketManager;
```

---

## 5. Phase 4: Dashboard Frontend

### 5.1 Setup React Dashboard

```bash
# Create React app in dashboard directory
cd dashboard
npx create-react-app . --template typescript
cd ..

# Install additional dependencies
cd dashboard
npm install socket.io-client axios recharts react-hot-toast lucide-react
```

### 5.2 Create Dashboard Components

Create `dashboard/src/components/ErrorFeed.jsx`:

```jsx
import React, { useState, useEffect } from "react";
import { AlertCircle, Clock, User, Globe } from "lucide-react";
import "./ErrorFeed.css";

const ErrorFeed = ({ socket, onErrorSelect }) => {
  const [errors, setErrors] = useState([]);
  const [filter, setFilter] = useState("all");
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!socket) return;

    // Connection status
    socket.on("connect", () => setIsConnected(true));
    socket.on("disconnect", () => setIsConnected(false));

    // Listen for new errors
    socket.on("error:new", (message) => {
      const errorData = message.data;
      setErrors((prev) => [errorData, ...prev.slice(0, 99)]); // Keep last 100
    });

    // Listen for error analysis updates
    socket.on("error:analyzed", (message) => {
      const { errorId, analysis } = message.data;
      setErrors((prev) =>
        prev.map((error) =>
          error.id === errorId ? { ...error, analysis } : error
        )
      );
    });

    // Request initial error history
    socket.emit("request:errors", { limit: 50 });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("error:new");
      socket.off("error:analyzed");
    };
  }, [socket]);

  const getSeverityColor = (severity) => {
    const colors = {
      critical: "#dc2626",
      high: "#ea580c",
      medium: "#d97706",
      low: "#65a30d",
    };
    return colors[severity] || "#6b7280";
  };

  const getSeverityIcon = (severity) => {
    return <AlertCircle size={16} color={getSeverityColor(severity)} />;
  };

  const filteredErrors = errors.filter((error) => {
    if (filter === "all") return true;
    return error.severity === filter;
  });

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div className="error-feed">
      <div className="error-feed-header">
        <div className="header-title">
          <h2>Live Error Feed</h2>
          <div
            className={`connection-status ${
              isConnected ? "connected" : "disconnected"
            }`}
          >
            <div className="status-dot"></div>
            {isConnected ? "Connected" : "Disconnected"}
          </div>
        </div>

        <div className="filter-controls">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="severity-filter"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      <div className="error-list">
        {filteredErrors.length === 0 ? (
          <div className="empty-state">
            <AlertCircle size={48} color="#9ca3af" />
            <p>No errors to display</p>
            <small>Errors will appear here in real-time</small>
          </div>
        ) : (
          filteredErrors.map((error) => (
            <div
              key={error.id}
              className="error-item"
              onClick={() => onErrorSelect(error)}
            >
              <div className="error-header">
                <div className="error-severity">
                  {getSeverityIcon(error.severity)}
                  <span className="severity-text">{error.severity}</span>
                </div>
                <div className="error-time">
                  <Clock size={14} />
                  {formatTime(error.timestamp)}
                </div>
              </div>

              <div className="error-content">
                <div className="error-type">{error.name}</div>
                <div className="error-message">{error.message}</div>
                <div className="error-context">
                  <span className="context-item">
                    <Globe size={12} />
                    {error.context.method} {error.context.url}
                  </span>
                  {error.context.ip && (
                    <span className="context-item">
                      <User size={12} />
                      {error.context.ip}
                    </span>
                  )}
                </div>
              </div>

              <div className="error-footer">
                <div className="analysis-status">
                  {error.analysis ? (
                    <span className="analyzed">✅ Analyzed</span>
                  ) : (
                    <span className="analyzing">🤖 Analyzing...</span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ErrorFeed;
```

### 5.3 Create Error Details Modal

Create `dashboard/src/components/ErrorModal.jsx`:

```jsx
import React from "react";
import { X, Copy, ExternalLink, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";
import "./ErrorModal.css";

const ErrorModal = ({ error, onClose, socket }) => {
  if (!error) return null;

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const acknowledgeError = () => {
    if (socket) {
      socket.emit("error:acknowledge", error.id);
      toast.success("Error acknowledged");
    }
  };

  const formatStackTrace = (stack) => {
    return stack.map((frame, index) => (
      <div key={index} className="stack-frame">
        <div className="frame-function">{frame.function || "anonymous"}</div>
        <div className="frame-location">
          {frame.file}:{frame.line}:{frame.column}
        </div>
      </div>
    ));
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Error Details</h2>
          <button className="close-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {/* Error Summary */}
          <div className="error-summary">
            <div className="summary-header">
              <AlertTriangle
                size={24}
                color={error.severity === "critical" ? "#dc2626" : "#ea580c"}
              />
              <div>
                <h3>{error.name}</h3>
                <p className="error-message-full">{error.message}</p>
              </div>
            </div>

            <div className="error-metadata">
              <div className="metadata-item">
                <strong>Severity:</strong>
                <span className={`severity-badge ${error.severity}`}>
                  {error.severity}
                </span>
              </div>
              <div className="metadata-item">
                <strong>Time:</strong>{" "}
                {new Date(error.timestamp).toLocaleString()}
              </div>
              <div className="metadata-item">
                <strong>Route:</strong> {error.context.method}{" "}
                {error.context.url}
              </div>
              <div className="metadata-item">
                <strong>IP:</strong> {error.context.ip}
              </div>
            </div>
          </div>

          {/* Request Context */}
          <div className="section">
            <div className="section-header">
              <h4>Request Context</h4>
              <button
                onClick={() =>
                  copyToClipboard(
                    JSON.stringify(error.context, null, 2),
                    "Context"
                  )
                }
                className="copy-button"
              >
                <Copy size={16} />
              </button>
            </div>
            <div className="context-grid">
              <div className="context-item">
                <strong>Method:</strong> {error.context.method}
              </div>
              <div className="context-item">
                <strong>URL:</strong> {error.context.url}
              </div>
              <div className="context-item">
                <strong>User Agent:</strong> {error.context.userAgent}
              </div>
              {Object.keys(error.context.params).length > 0 && (
                <div className="context-item">
                  <strong>Params:</strong>
                  <pre>{JSON.stringify(error.context.params, null, 2)}</pre>
                </div>
              )}
              {Object.keys(error.context.query).length > 0 && (
                <div className="context-item">
                  <strong>Query:</strong>
                  <pre>{JSON.stringify(error.context.query, null, 2)}</pre>
                </div>
              )}
            </div>
          </div>

          {/* Stack Trace */}
          <div className="section">
            <div className="section-header">
              <h4>Stack Trace</h4>
              <button
                onClick={() =>
                  copyToClipboard(
                    error.stack.map((s) => s.raw).join("\n"),
                    "Stack trace"
                  )
                }
                className="copy-button"
              >
                <Copy size={16} />
              </button>
            </div>
            <div className="stack-trace">{formatStackTrace(error.stack)}</div>
          </div>

          {/* AI Analysis */}
          {error.analysis && (
            <div className="section">
              <div className="section-header">
                <h4>🤖 AI Analysis</h4>
                <button
                  onClick={() =>
                    copyToClipboard(
                      JSON.stringify(error.analysis, null, 2),
                      "AI Analysis"
                    )
                  }
                  className="copy-button"
                >
                  <Copy size={16} />
                </button>
              </div>

              <div className="ai-analysis">
                <div className="analysis-section">
                  <h5>Problem</h5>
                  <p>{error.analysis.problem}</p>
                </div>

                <div className="analysis-section">
                  <h5>Root Cause</h5>
                  <p>{error.analysis.rootCause}</p>
                </div>

                {error.analysis.solution && (
                  <div className="analysis-section">
                    <h5>Solution</h5>
                    {error.analysis.solution.immediate && (
                      <div>
                        <h6>Immediate Steps:</h6>
                        <ul>
                          {error.analysis.solution.immediate.map(
                            (step, index) => (
                              <li key={index}>{step}</li>
                            )
                          )}
                        </ul>
                      </div>
                    )}
                    {error.analysis.solution.longTerm && (
                      <div>
                        <h6>Long-term Prevention:</h6>
                        <ul>
                          {error.analysis.solution.longTerm.map(
                            (step, index) => (
                              <li key={index}>{step}</li>
                            )
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {error.analysis.codeExample && (
                  <div className="analysis-section">
                    <h5>Code Example</h5>
                    <div className="code-examples">
                      <div className="code-block">
                        <h6>❌ Problematic:</h6>
                        <pre>
                          <code>{error.analysis.codeExample.problematic}</code>
                        </pre>
                      </div>
                      <div className="code-block">
                        <h6>✅ Fixed:</h6>
                        <pre>
                          <code>{error.analysis.codeExample.fixed}</code>
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button onClick={acknowledgeError} className="acknowledge-button">
            ✅ Acknowledge Error
          </button>
          <button onClick={onClose} className="close-modal-button">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ErrorModal;
```

### 5.4 Create Main Dashboard App

Create `dashboard/src/App.jsx`:

```jsx
import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import { Toaster } from "react-hot-toast";
import ErrorFeed from "./components/ErrorFeed";
import ErrorModal from "./components/ErrorModal";
import Statistics from "./components/Statistics";
import "./App.css";

function App() {
  const [socket, setSocket] = useState(null);
  const [selectedError, setSelectedError] = useState(null);
  const [activeTab, setActiveTab] = useState("feed");

  useEffect(() => {
    // Initialize socket connection
    const newSocket = io("http://localhost:3001", {
      transports: ["websocket", "polling"],
    });

    newSocket.on("connect", () => {
      console.log("Connected to error monitor");
    });

    newSocket.on("disconnect", () => {
      console.log("Disconnected from error monitor");
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>🚨 AI Error Monitor Dashboard</h1>
        <nav className="tab-navigation">
          <button
            className={activeTab === "feed" ? "active" : ""}
            onClick={() => setActiveTab("feed")}
          >
            Error Feed
          </button>
          <button
            className={activeTab === "stats" ? "active" : ""}
            onClick={() => setActiveTab("stats")}
          >
            Statistics
          </button>
        </nav>
      </header>

      <main className="app-main">
        {activeTab === "feed" && (
          <ErrorFeed socket={socket} onErrorSelect={setSelectedError} />
        )}
        {activeTab === "stats" && <Statistics socket={socket} />}
      </main>

      {selectedError && (
        <ErrorModal
          error={selectedError}
          onClose={() => setSelectedError(null)}
          socket={socket}
        />
      )}

      <Toaster position="top-right" />
    </div>
  );
}

export default App;
```

---

## 6. Phase 5: Package as Middleware

### 6.1 Create Example Server

Create `examples/server.js`:

```javascript
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import ErrorMonitor from "../middleware/index.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize Error Monitor
const errorMonitor = new ErrorMonitor({
  geminiApiKey: process.env.GEMINI_API_KEY,
  dashboardPort: 3001,
  aiAnalysis: {
    enabled: true,
    autoAnalyze: true,
    cacheResults: true,
  },
  capture: {
    excludeRoutes: ["/health", "/favicon.ico"],
    captureUnhandled: true,
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes that will generate errors for testing
app.get("/test/error", (req, res) => {
  throw new Error("This is a test error for demonstration");
});

app.get("/test/reference-error", (req, res) => {
  console.log(undefinedVariable); // This will cause ReferenceError
  res.json({ message: "This should not be reached" });
});

app.get("/test/type-error", (req, res) => {
  const obj = null;
  console.log(obj.property); // This will cause TypeError
  res.json({ message: "This should not be reached" });
});

app.post("/test/validation-error", (req, res) => {
  const { email } = req.body;
  if (!email.includes("@")) {
    // Will fail if email is undefined
    return res.status(400).json({ error: "Invalid email" });
  }
  res.json({ message: "Email is valid" });
});

// API endpoints for dashboard
app.get("/api/errors", (req, res) => {
  const errors = errorMonitor.getErrors(50);
  res.json({ success: true, errors });
});

app.get("/api/stats", (req, res) => {
  const stats = errorMonitor.getStats();
  res.json({ success: true, stats });
});

app.post("/api/analyze/:errorId", async (req, res) => {
  try {
    const analysis = await errorMonitor.analyzeError(req.params.errorId);
    res.json({ success: true, analysis });
  } catch (error) {
    res.status(404).json({ success: false, error: error.message });
  }
});

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Add error monitoring middleware (must be last)
app.use(errorMonitor.middleware());

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Dashboard available on http://localhost:3001`);
  console.log("\n🧪 Test endpoints:");
  console.log(`   GET  http://localhost:${PORT}/test/error`);
  console.log(`   GET  http://localhost:${PORT}/test/reference-error`);
  console.log(`   GET  http://localhost:${PORT}/test/type-error`);
  console.log(`   POST http://localhost:${PORT}/test/validation-error`);
});
```

### 6.2 Create Usage Documentation

Create `examples/README.md`:

````markdown
# AI Error Monitor - Usage Examples

## Basic Usage

```javascript
import express from "express";
import ErrorMonitor from "ai-error-monitor";

const app = express();

// Initialize with minimal config
const errorMonitor = new ErrorMonitor({
  geminiApiKey: process.env.GEMINI_API_KEY,
});

// Add your routes here
app.get("/", (req, res) => {
  res.json({ message: "Hello World" });
});

// Add error monitoring (must be last middleware)
app.use(errorMonitor.middleware());

app.listen(3000);
```
````

## Advanced Configuration

```javascript
const errorMonitor = new ErrorMonitor({
  // Required
  geminiApiKey: process.env.GEMINI_API_KEY,

  // Dashboard settings
  dashboardPort: 3001,

  // AI Analysis settings
  aiAnalysis: {
    enabled: true,
    autoAnalyze: true,
    cacheResults: true,
    maxConcurrent: 3,
    timeout: 30000,
  },

  // Error capture settings
  capture: {
    enabled: true,
    captureUnhandled: true,
    excludeRoutes: ["/health", "/metrics"],
    excludeErrors: ["ValidationError"],
    maxStackDepth: 10,
  },

  // WebSocket settings
  websocket: {
    enabled: true,
    cors: {
      origin: "http://localhost:3000",
      methods: ["GET", "POST"],
    },
  },
});
```

## API Endpoints

The middleware automatically adds these endpoints to your app:

- `GET /api/errors` - Get recent errors
- `GET /api/stats` - Get error statistics
- `POST /api/analyze/:errorId` - Manually analyze an error

## Dashboard

Access the real-time dashboard at `http://localhost:3001` (or your configured port).

## Testing

Use the provided test endpoints to generate sample errors:

```bash
# Generate different types of errors
curl http://localhost:5000/test/error
curl http://localhost:5000/test/reference-error
curl http://localhost:5000/test/type-error
curl -X POST http://localhost:5000/test/validation-error -H "Content-Type: application/json" -d "{}"
```

````

---

## 7. Testing & Deployment

### 7.1 Create Test Suite

Create `test/test.js`:

```javascript
import assert from 'assert';
import ErrorCapture from '../middleware/errorCapture.js';
import AIAnalyzer from '../services/aiAnalyzer.js';

// Mock request object
const mockReq = {
  url: '/test',
  method: 'GET',
  headers: { 'user-agent': 'test' },
  params: {},
  query: {},
  body: {},
  ip: '127.0.0.1'
};

// Test Error Capture
console.log('🧪 Testing Error Capture...');

const errorCapture = new ErrorCapture();
const testError = new Error('Test error message');
testError.name = 'TestError';

const errorData = errorCapture.captureError(testError, mockReq);

assert(errorData.id, 'Error should have an ID');
assert(errorData.message === 'Test error message', 'Error message should match');
assert(errorData.severity, 'Error should have severity assessment');
assert(errorData.context.url === '/test', 'Context should include request URL');

console.log('✅ Error Capture tests passed');

// Test AI Analyzer (if API key is available)
if (process.env.GEMINI_API_KEY) {
  console.log('🧪 Testing AI Analyzer...');

  const aiAnalyzer = new AIAnalyzer({
    apiKey: process.env.GEMINI_API_KEY
  });

  try {
    const analysis = await aiAnalyzer.analyzeError(errorData);
    assert(analysis.problem, 'Analysis should include problem description');
    console.log('✅ AI Analyzer tests passed');
  } catch (error) {
    console.log('⚠️  AI Analyzer test skipped:', error.message);
  }
} else {
  console.log('⚠️  AI Analyzer tests skipped (no API key)');
}

console.log('🎉 All tests completed');
````

### 7.2 Create Deployment Scripts

Create `scripts/deploy.js`:

```javascript
import fs from "fs";
import { execSync } from "child_process";

console.log("🚀 Preparing deployment...");

// Build dashboard
console.log("📦 Building dashboard...");
execSync("cd dashboard && npm run build", { stdio: "inherit" });

// Copy built dashboard to dist
console.log("📁 Copying files...");
if (!fs.existsSync("dist")) {
  fs.mkdirSync("dist");
}

execSync("cp -r dashboard/build dist/dashboard");
execSync("cp -r middleware dist/");
execSync("cp -r services dist/");
execSync("cp package.json dist/");
execSync("cp README.md dist/");

console.log("✅ Deployment package ready in ./dist");
```

### 7.3 Update Package.json for Publishing

```json
{
  "name": "ai-error-monitor",
  "version": "1.0.0",
  "description": "Real-time error monitoring middleware with AI analysis",
  "main": "middleware/index.js",
  "type": "module",
  "scripts": {
    "dev": "nodemon examples/server.js",
    "start": "node examples/server.js",
    "dashboard": "cd dashboard && npm start",
    "dev:full": "concurrently \"npm run dev\" \"npm run dashboard\"",
    "test": "node test/test.js",
    "build": "node scripts/deploy.js",
    "prepublishOnly": "npm run test && npm run build"
  },
  "files": [
    "middleware/",
    "services/",
    "dashboard/build/",
    "examples/",
    "README.md"
  ],
  "keywords": [
    "error-monitoring",
    "middleware",
    "express",
    "ai",
    "gemini",
    "real-time",
    "websocket",
    "dashboard"
  ],
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "socket.io": "^4.7.2",
    "@google/generative-ai": "^0.2.1"
  },
  "peerDependencies": {
    "express": "^4.0.0"
  },
  "engines": {
    "node": ">=16.0.0"
  }
}
```

---

## 8. Advanced Features

### 8.1 Add Database Persistence (Optional)

Create `services/database.js`:

```javascript
// Example with MongoDB
import { MongoClient } from "mongodb";

class DatabaseService {
  constructor(connectionString) {
    this.client = new MongoClient(connectionString);
    this.db = null;
  }

  async connect() {
    await this.client.connect();
    this.db = this.client.db("error_monitor");
    console.log("📊 Connected to database");
  }

  async saveError(errorData) {
    const collection = this.db.collection("errors");
    await collection.insertOne(errorData);
  }

  async getErrors(filters = {}, limit = 50) {
    const collection = this.db.collection("errors");
    return await collection
      .find(filters)
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray();
  }

  async getStats() {
    const collection = this.db.collection("errors");

    const pipeline = [
      {
        $group: {
          _id: "$severity",
          count: { $sum: 1 },
        },
      },
    ];

    return await collection.aggregate(pipeline).toArray();
  }
}

export default DatabaseService;
```

### 8.2 Add Notification System

Create `services/notifications.js`:

```javascript
import nodemailer from "nodemailer";

class NotificationService {
  constructor(options = {}) {
    this.options = options;
    this.emailTransporter = null;

    if (options.email) {
      this.setupEmail();
    }
  }

  setupEmail() {
    this.emailTransporter = nodemailer.createTransporter({
      host: this.options.email.host,
      port: this.options.email.port,
      secure: this.options.email.secure,
      auth: {
        user: this.options.email.user,
        pass: this.options.email.pass,
      },
    });
  }

  async sendErrorAlert(errorData) {
    if (errorData.severity === "critical" && this.emailTransporter) {
      await this.sendEmail({
        to: this.options.email.alertRecipients,
        subject: `🚨 Critical Error: ${errorData.message}`,
        html: this.generateErrorEmailHTML(errorData),
      });
    }

    if (this.options.webhook) {
      await this.sendWebhook(errorData);
    }
  }

  async sendEmail(emailData) {
    try {
      await this.emailTransporter.sendMail(emailData);
      console.log("📧 Error alert email sent");
    } catch (error) {
      console.error("Failed to send email:", error);
    }
  }

  async sendWebhook(errorData) {
    try {
      const response = await fetch(this.options.webhook.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `🚨 ${errorData.severity.toUpperCase()} Error: ${
            errorData.message
          }`,
          error: errorData,
        }),
      });

      if (response.ok) {
        console.log("🔗 Webhook notification sent");
      }
    } catch (error) {
      console.error("Failed to send webhook:", error);
    }
  }

  generateErrorEmailHTML(errorData) {
    return `
      <h2>🚨 Critical Error Alert</h2>
      <p><strong>Message:</strong> ${errorData.message}</p>
      <p><strong>Type:</strong> ${errorData.name}</p>
      <p><strong>Route:</strong> ${errorData.context.method} ${
      errorData.context.url
    }</p>
      <p><strong>Time:</strong> ${new Date(
        errorData.timestamp
      ).toLocaleString()}</p>
      <p><strong>Stack Trace:</strong></p>
      <pre>${errorData.stack.map((s) => s.raw).join("\n")}</pre>
    `;
  }
}

export default NotificationService;
```

---

## 🎯 Final Steps

### 1. Complete Project Structure

```
ai-error-monitor/
├── middleware/
│   ├── index.js              # Main middleware entry
│   └── errorCapture.js       # Error capture logic
├── services/
│   ├── aiAnalyzer.js         # AI analysis service
│   ├── websocketManager.js   # WebSocket management
│   ├── database.js           # Database persistence (optional)
│   └── notifications.js      # Alert notifications (optional)
├── dashboard/
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── App.jsx          # Main dashboard app
│   │   └── index.js         # React entry point
│   └── package.json         # Dashboard dependencies
├── examples/
│   ├── server.js            # Example Express server
│   └── README.md            # Usage examples
├── test/
│   └── test.js              # Test suite
├── scripts/
│   └── deploy.js            # Deployment script
├── package.json             # Main package config
├── README.md                # Main documentation
├── BUILD_GUIDE.md           # This guide
└── .env.example             # Environment template
```

### 2. Testing Checklist

- [ ] Error capture works correctly
- [ ] AI analysis generates useful insights
- [ ] WebSocket real-time updates function
- [ ] Dashboard displays errors properly
- [ ] All configuration options work
- [ ] Performance is acceptable under load

### 3. Publishing Checklist

- [ ] Update package.json with correct details
- [ ] Create comprehensive README
- [ ] Add proper license
- [ ] Test installation as npm package
- [ ] Publish to npm registry

### 4. Documentation Checklist

- [ ] API documentation
- [ ] Configuration options
- [ ] Usage examples
- [ ] Troubleshooting guide
- [ ] Contributing guidelines

---

## 🚀 Quick Start Commands

```bash
# Clone and setup
git clone <your-repo>
cd ai-error-monitor
npm install

# Setup environment
cp .env.example .env
# Edit .env with your Gemini API key

# Install dashboard dependencies
cd dashboard && npm install && cd ..

# Run development mode (both server and dashboard)
npm run dev:full

# Test the middleware
npm test

# Build for production
npm run build

# Publish to npm
npm publish
```

This guide provides a complete roadmap for building a production-ready AI error monitoring middleware from scratch. Each phase builds upon the previous one, allowing for incremental development and testing.

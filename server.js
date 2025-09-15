import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage for errors with analysis
const errorHistory = [];

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Sample error templates
const sampleErrors = [
  {
    message: "TypeError: Cannot read property 'length' of undefined",
    stack: `TypeError: Cannot read property 'length' of undefined
    at processArray (/app/utils/helper.js:15:23)
    at main (/app/index.js:8:12)
    at Object.<anonymous> (/app/index.js:12:1)`,
    type: "TypeError",
    severity: "high",
  },
  {
    message: "ReferenceError: myVariable is not defined",
    stack: `ReferenceError: myVariable is not defined
    at calculateTotal (/app/calculator.js:42:15)
    at processOrder (/app/orders.js:28:9)
    at Object.<anonymous> (/app/main.js:15:1)`,
    type: "ReferenceError",
    severity: "medium",
  },
  {
    message: "SyntaxError: Unexpected token '}' in JSON at position 45",
    stack: `SyntaxError: Unexpected token '}' in JSON at position 45
    at JSON.parse (<anonymous>)
    at parseConfig (/app/config.js:12:21)
    at initApp (/app/app.js:8:15)`,
    type: "SyntaxError",
    severity: "high",
  },
];

app.post("/send-error", async (req, res) => {
  try {
    // Select a random sample error
    const randomError =
      sampleErrors[Math.floor(Math.random() * sampleErrors.length)];

    const errorData = {
      id: Date.now().toString(),
      message: randomError.message,
      stack: randomError.stack,
      type: randomError.type,
      severity: randomError.severity,
      timestamp: new Date().toISOString(),
    };

    // Prepare concise prompt for Gemini
    const prompt = `Analyze this JavaScript error and provide a SHORT, PRECISE solution:

Error: ${errorData.message}
Stack: ${errorData.stack}

Respond in this format:
**Problem:** [Brief explanation in 1-2 sentences]
**Solution:** [Specific fix in 2-3 bullet points]
**Code Fix:** [Show the problematic line and corrected version]

Keep it concise and highlight the exact issue.`;

    // Call Gemini AI
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(prompt);
    const aiAnalysis = result.response.text();

    // Create complete error record
    const errorRecord = {
      ...errorData,
      aiAnalysis,
      analyzed: true,
    };

    // Store in history
    errorHistory.unshift(errorRecord); // Add to beginning for newest first

    // Return response
    res.json({
      success: true,
      error: errorRecord,
      totalErrors: errorHistory.length,
    });
  } catch (error) {
    console.error("Error processing request:", error);
    res.status(500).json({
      success: false,
      error: "Failed to process error analysis",
      details: error.message,
    });
  }
});

// Get error history
app.get("/errors", (req, res) => {
  res.json({
    success: true,
    errors: errorHistory,
    total: errorHistory.length,
  });
});

// Get specific error by ID
app.get("/errors/:id", (req, res) => {
  const error = errorHistory.find((e) => e.id === req.params.id);
  if (!error) {
    return res.status(404).json({
      success: false,
      error: "Error not found",
    });
  }
  res.json({
    success: true,
    error,
  });
});

app.get("/health", (req, res) => {
  res.json({ status: "Server is running", errors: errorHistory.length });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});

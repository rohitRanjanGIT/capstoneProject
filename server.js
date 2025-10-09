import express from "express";
import cors from "cors";
import dotenv from "dotenv";
// Use the new import for GoogleGenAI
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Gemini API with the new format
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// In-memory store for errors
let errorHistory = [];

// Helper: Generate a random error
function generateRandomError() {
  const severities = ["low", "medium", "high"];
  const types = ["TypeError", "ReferenceError", "SyntaxError", "RangeError"];
  const messages = [
    "Cannot read properties of undefined (reading 'length')",
    "Unexpected token '<' in JSON at position 0",
    "Maximum call stack size exceeded",
    "x is not defined",
  ];

  const severity = severities[Math.floor(Math.random() * severities.length)];
  const type = types[Math.floor(Math.random() * types.length)];
  const message = messages[Math.floor(Math.random() * messages.length)];
  const stack = `Error: ${message}\n    at App.js:42:13\n    at render (App.js:10:5)\n    at main (index.js:3:1)`;

  return {
    id: Date.now().toString(),
    severity,
    type,
    message,
    stack,
    timestamp: Date.now(),
  };
}

// ✅ Route: Get all previous errors
app.get("/errors", (req, res) => {
  res.json({ success: true, errors: errorHistory });
});

// ✅ Route: Generate new error + AI analysis
app.post("/send-error", async (req, res) => {
  try {
    const error = generateRandomError();

    const prompt = `
You are an AI debugger. Analyze this JavaScript error and explain what might have caused it.
Provide a short explanation and a possible fix.

Error Type: ${error.type}
Message: ${error.message}
Stack Trace:
${error.stack}
`;

    // Use the new format for generateContent
    const aiResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash", // Using the model name as requested
      contents: [{ text: prompt }], // Contents should be an array of parts
      // You can add thinkingConfig here if needed, but it's typically for fine-tuning performance.
      // For general analysis, it's often not required unless you see performance issues.
      // config: {
      //   thinkingConfig: {
      //     thinkingBudget: 0,
      //   },
      // }
    });

    const aiAnalysis =
      aiResponse.text ||
      "No AI analysis available. Please verify your API key or model name.";

    const analyzedError = { ...error, aiAnalysis };

    // Add to in-memory history (latest first)
    errorHistory.unshift(analyzedError);

    console.log("✅ AI Analysis Generated for:", error.type);

    res.json({ success: true, error: analyzedError });
  } catch (err) {
    console.error("❌ Error generating AI analysis:", err);
    res.status(500).json({
      success: false,
      message: "Failed to generate AI analysis.",
      error: err.message,
    });
  }
});

// ✅ Start the server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

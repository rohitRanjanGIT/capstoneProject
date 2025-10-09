// Script to list available Gemini models
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

async function listAvailableModels() {
  try {
    console.log("🔍 Fetching available Gemini models...\n");

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    // List all available models
    const models = await genAI.listModels();

    console.log("Available models:");
    console.log("================");

    models.forEach((model, index) => {
      console.log(`${index + 1}. Model: ${model.name}`);
      console.log(`   Display Name: ${model.displayName}`);
      console.log(`   Description: ${model.description}`);
      console.log(
        `   Supported Methods: ${
          model.supportedGenerationMethods?.join(", ") || "N/A"
        }`
      );
      console.log("");
    });
  } catch (error) {
    console.error("❌ Failed to list models:", error.message);
    console.log("\n💡 Make sure GEMINI_API_KEY is set in your .env file");
  }
}

listAvailableModels();

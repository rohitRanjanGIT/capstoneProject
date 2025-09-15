#!/usr/bin/env node

import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const program = new Command();

// Initialize Gemini AI
let genAI;

function initializeAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.log(chalk.red("❌ GEMINI_API_KEY not found"));
    console.log(chalk.yellow("💡 Set your API key:"));
    console.log(chalk.gray('   export GEMINI_API_KEY="your_key_here"'));
    console.log(
      chalk.gray("   Or create a .env file with: GEMINI_API_KEY=your_key_here")
    );
    console.log(
      chalk.blue("🔗 Get your key at: https://makersuite.google.com/app/apikey")
    );
    process.exit(1);
  }
  genAI = new GoogleGenerativeAI(apiKey);
}

async function analyzeError(errorMessage, stackTrace = "", options = {}) {
  const { verbose = false, format = "structured" } = options;

  const spinner = ora("🤖 Analyzing error with AI...").start();

  try {
    let prompt = `Analyze this JavaScript error and provide a clear, actionable solution:

Error: ${errorMessage}`;

    if (stackTrace) {
      prompt += `\nStack Trace: ${stackTrace}`;
    }

    if (format === "structured") {
      prompt += `\n\nRespond in this format:
**Problem:** [Brief explanation in 1-2 sentences]
**Root Cause:** [What specifically caused this error]
**Solution:** [Step-by-step fix in bullet points]
**Code Example:** [Show the problematic code and corrected version if applicable]
**Prevention:** [How to avoid this error in the future]

Keep it concise but thorough.`;
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(prompt);
    const analysis = result.response.text();

    spinner.stop();

    // Display results
    console.log(chalk.blue("\n🔍 AI Error Analysis\n"));
    console.log(chalk.gray("═".repeat(60)));
    console.log(chalk.red(`📋 Error: ${errorMessage}`));

    if (stackTrace && verbose) {
      console.log(
        chalk.gray(
          `📍 Stack: ${stackTrace.substring(0, 100)}${
            stackTrace.length > 100 ? "..." : ""
          }`
        )
      );
    }

    console.log(chalk.gray("═".repeat(60)));

    // Format the AI response
    const lines = analysis.split("\n");
    lines.forEach((line) => {
      if (line.startsWith("**") && line.endsWith("**")) {
        console.log(chalk.cyan(line.replace(/\*\*/g, "")));
      } else if (line.trim().startsWith("- ") || line.trim().startsWith("• ")) {
        console.log(chalk.white(`  ${line.trim()}`));
      } else if (line.trim()) {
        console.log(chalk.white(line));
      }
    });

    console.log(chalk.gray("═".repeat(60)));
    console.log(chalk.green("✅ Analysis complete!"));
  } catch (error) {
    spinner.stop();
    console.log(chalk.red("❌ Analysis failed:"), error.message);

    if (error.message.includes("API_KEY")) {
      console.log(chalk.yellow("💡 Check your GEMINI_API_KEY"));
    }
  }
}

// CLI Commands
program
  .name("ai-error-analyzer")
  .description("🤖 AI-powered JavaScript error analyzer")
  .version("1.0.0");

program
  .command("analyze")
  .alias("a")
  .description("Analyze a JavaScript error with AI")
  .option("-e, --error <message>", "error message to analyze")
  .option("-f, --file <path>", "analyze error from log file")
  .option("-s, --stack <trace>", "include stack trace")
  .option("-v, --verbose", "show detailed output")
  .option("--format <type>", "output format (structured|simple)", "structured")
  .action(async (options) => {
    initializeAI();

    let errorMessage = "";
    let stackTrace = "";

    if (options.file) {
      try {
        const content = fs.readFileSync(options.file, "utf8");
        // Try to extract error and stack from log file
        const lines = content.split("\n");
        errorMessage =
          lines.find(
            (line) =>
              line.includes("Error:") ||
              line.includes("TypeError:") ||
              line.includes("ReferenceError:") ||
              line.includes("SyntaxError:")
          ) || content.substring(0, 200);

        stackTrace = content;
      } catch (err) {
        console.log(chalk.red(`❌ Could not read file: ${options.file}`));
        console.log(chalk.gray(`Error: ${err.message}`));
        process.exit(1);
      }
    } else if (options.error) {
      errorMessage = options.error;
      stackTrace = options.stack || "";
    } else {
      console.log(
        chalk.red("❌ Please provide either --error or --file option")
      );
      console.log(chalk.yellow("Examples:"));
      console.log(
        chalk.gray(
          "  aea analyze --error \"TypeError: Cannot read property 'length' of undefined\""
        )
      );
      console.log(chalk.gray("  aea analyze --file error.log"));
      process.exit(1);
    }

    await analyzeError(errorMessage, stackTrace, {
      verbose: options.verbose,
      format: options.format,
    });
  });

program
  .command("demo")
  .alias("d")
  .description("Run a demo analysis with sample errors")
  .action(async () => {
    initializeAI();

    const sampleErrors = [
      {
        message: "TypeError: Cannot read property 'length' of undefined",
        stack: `TypeError: Cannot read property 'length' of undefined
    at processArray (/app/utils/helper.js:15:23)
    at validateInput (/app/validator.js:8:12)
    at main (/app/index.js:25:5)`,
      },
      {
        message: "ReferenceError: myVariable is not defined",
        stack: `ReferenceError: myVariable is not defined
    at calculateTotal (/app/calculator.js:42:15)
    at processOrder (/app/orders.js:28:9)`,
      },
    ];

    console.log(chalk.blue("🎯 Running demo analysis...\n"));

    const randomError =
      sampleErrors[Math.floor(Math.random() * sampleErrors.length)];
    await analyzeError(randomError.message, randomError.stack, {
      verbose: true,
    });
  });

program
  .command("setup")
  .description("Setup your Gemini API key")
  .action(() => {
    console.log(chalk.blue("🔧 API Key Setup\n"));
    console.log(chalk.yellow("1. Get your Gemini API key:"));
    console.log(chalk.gray("   https://makersuite.google.com/app/apikey\n"));
    console.log(chalk.yellow("2. Set the environment variable:"));
    console.log(chalk.gray('   export GEMINI_API_KEY="your_key_here"\n'));
    console.log(chalk.yellow("3. Or create a .env file:"));
    console.log(chalk.gray('   echo "GEMINI_API_KEY=your_key_here" > .env\n'));
    console.log(chalk.green("4. Test with: aea demo"));
  });

// Handle unknown commands
program.on("command:*", () => {
  console.log(chalk.red(`❌ Unknown command: ${program.args.join(" ")}`));
  console.log(chalk.yellow("Available commands:"));
  console.log(chalk.gray('  aea analyze --error "your error message"'));
  console.log(chalk.gray("  aea demo"));
  console.log(chalk.gray("  aea setup"));
  console.log(chalk.gray("  aea --help"));
});

program.parse();
